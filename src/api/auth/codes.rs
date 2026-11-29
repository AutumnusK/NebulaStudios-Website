//! 邮箱验证码的签发与校验；注册、重发、注销、改密与密码重置共用。

use crate::api::AppState;
use crate::error::ApiError;
use crate::extractors::constant_time_eq;
use crate::mailer::Locale;
use crate::model::user::{User, UserId};
use crate::model::verification::{
    MAX_ATTEMPTS, NewEmailVerification, VERIFICATION_TTL, VerificationCode, VerificationPurpose,
};

/// 签发验证码并异步发送邮件（发送不阻塞调用方响应）；落库失败才是请求失败，
/// 发送失败只记日志——用户可经对应端点补发。邮件主题随用途区分。
pub(crate) async fn issue_and_send_code(
    state: &AppState,
    user: &User,
    purpose: VerificationPurpose,
    locale: Locale,
) -> Result<(), ApiError> {
    let code = VerificationCode::generate();
    let now = state.clock.now();
    let entry = NewEmailVerification {
        user_id: user.id,
        code_hash: state.code_hasher.hash(code.as_str()),
        expires_at: now + VERIFICATION_TTL,
        purpose,
        sent_to: user.email.clone(),
    };
    state.verification_repo.issue(&entry, now).await.map_err(anyhow::Error::from)?;
    crate::api::send_code_email(state, &user.email, purpose, &code, locale);
    Ok(())
}

/// 校验某用途下的验证码：时效、限次、恒时比较，错码自动计数。
/// 成功返回验证码记录 id，由调用方决定消费后的附带动作。
///
/// # Errors
/// 无未消费验证码、过期、打满限次或比对不符时返回
/// [`ApiError::InvalidVerificationCode`]。
pub(crate) async fn check_verification_code(
    state: &AppState,
    user_id: &UserId,
    expected_email: &str,
    code: &str,
    purpose: VerificationPurpose,
) -> Result<uuid::Uuid, ApiError> {
    let invalid = ApiError::InvalidVerificationCode;
    let Some(verification) = state
        .verification_repo
        .latest_unconsumed(user_id, purpose)
        .await
        .map_err(anyhow::Error::from)?
    else {
        return Err(invalid);
    };
    // 码绑定签发时的邮箱：改邮箱后，旧地址收到的码不得再确认
    if !verification.sent_to.eq_ignore_ascii_case(expected_email) {
        return Err(invalid);
    }
    if verification.expires_at <= state.clock.now() {
        return Err(invalid);
    }
    // 先原子预占一次尝试，再做比较：并发请求不能各自读到旧计数
    let reserved = state
        .verification_repo
        .reserve_attempt(&verification.id, MAX_ATTEMPTS)
        .await
        .map_err(anyhow::Error::from)?;
    if !reserved {
        return Err(invalid);
    }
    let candidate = state.code_hasher.hash(code);
    if !constant_time_eq(candidate.as_bytes(), verification.code_hash.as_bytes()) {
        return Err(invalid);
    }
    Ok(verification.id)
}
