//! 口令强度、哈希与校验；注册、登录、改密与密码重置共用。

use crate::error::ApiError;
use crate::model::password::{PasswordCheck, PasswordHash};

/// 口令强度规则（v3 语义，注册与改密共用）：16–64 位且含大小写、数字、标点。
/// 返回第一个不满足项的 code；合规返回 `None`。
#[must_use]
pub(crate) fn password_problem(password: &str) -> Option<&'static str> {
    let len = password.chars().count();
    if len < 16 {
        return Some("password_too_short");
    }
    if len > 64 {
        return Some("password_too_long");
    }
    let has_digit = password.chars().any(|c| c.is_ascii_digit());
    let has_lower = password.chars().any(|c| c.is_ascii_lowercase());
    let has_upper = password.chars().any(|c| c.is_ascii_uppercase());
    let has_special = password.chars().any(|c| c.is_ascii_punctuation());
    if !has_digit {
        return Some("password_missing_digit");
    }
    if !has_lower {
        return Some("password_missing_lowercase");
    }
    if !has_upper {
        return Some("password_missing_uppercase");
    }
    if !has_special {
        return Some("password_missing_special");
    }
    None
}

/// 在阻塞线程池上校验口令；存储哈希损坏（非口令错）按 500 处理。
pub(crate) async fn verify_password_in_background(
    hash: PasswordHash,
    plain: String,
) -> Result<bool, ApiError> {
    tokio::task::spawn_blocking(move || hash.verify(&plain))
        .await
        .map_err(anyhow::Error::from)?
        .map_err(|err| ApiError::Internal(anyhow::Error::new(err)))
}

/// 登录时校验口令；参数落后时在同一阻塞任务内按当前配置重算新哈希，
/// 返回值可直接用于决定是否写回（AGENTS §2）。
pub(crate) async fn verify_login_password(
    hash: PasswordHash,
    plain: String,
) -> Result<PasswordCheck, ApiError> {
    tokio::task::spawn_blocking(move || hash.verify_and_upgrade(&plain))
        .await
        .map_err(anyhow::Error::from)?
        .map_err(|err| ApiError::Internal(anyhow::Error::new(err)))
}

/// 在阻塞线程池上计算口令哈希。
pub(crate) async fn hash_password_in_background(plain: String) -> Result<PasswordHash, ApiError> {
    tokio::task::spawn_blocking(move || PasswordHash::hash(&plain))
        .await
        .map_err(anyhow::Error::from)?
        .map_err(|err| ApiError::Internal(anyhow::Error::new(err)))
}
