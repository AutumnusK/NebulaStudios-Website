//! 会话签发与 cookie 响应组装；登录、二段验证与社交登录共用。

use axum::Json;
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};

use crate::api::{
    AppState, cookie_max_age, set_access_cookie, set_csrf_cookie, set_refresh_cookie,
};
use crate::error::ApiError;
use crate::model::tokens::{AccessClaims, RefreshToken, random_hex_32, sign_access};
use crate::model::user::{User, UserId};
use uuid::Uuid;

/// 一次会话签发的三个明文凭据；csrf 与 refresh 同步轮转（ADR-0005）。
pub(crate) struct SessionTokens {
    /// access JWT。
    pub access: String,
    /// refresh 明文。
    pub refresh: String,
    /// csrf 双提交令牌，随 cookie 下发、随头回显。
    pub csrf: String,
}

/// 只签第一方 access JWT；登录与刷新共用，`token_version` 写入 `ver` claim。
pub(crate) fn sign_access_for(
    state: &AppState,
    user_id: UserId,
    token_version: i64,
) -> Result<String, ApiError> {
    let claims = AccessClaims::user_session(
        user_id,
        state.clock.now(),
        state.session.access_ttl,
        token_version,
    );
    sign_access(&claims, state.jwt.encode())
        .map_err(|err| ApiError::Internal(anyhow::Error::new(err)))
}

/// 登录成功后签发全新会话（access JWT + 新 refresh 家族 + csrf 令牌）。
/// 刷新不得走这里——轮转须留在原家族内，否则重放撤销伤不到新代（见 refresh.rs）。
pub(crate) async fn issue_session(
    state: &AppState,
    user_id: UserId,
    token_version: i64,
) -> Result<SessionTokens, ApiError> {
    let access = sign_access_for(state, user_id, token_version)?;

    let refresh = RefreshToken::generate();
    let family = crate::model::tokens::NewRefreshFamily {
        family_id: Uuid::now_v7(),
        user_id,
        client_id: None,
        scope: String::new(),
        token_hash: refresh.to_hash_hex(),
        expires_at: state.clock.now() + state.session.refresh_ttl,
    };
    state
        .refresh_repo
        .create_family(&family, state.clock.now())
        .await
        .map_err(anyhow::Error::from)?;
    Ok(SessionTokens { access, refresh: refresh.as_str().to_owned(), csrf: random_hex_32() })
}

/// 组装带会话 cookie 的响应；登录与二段共用（ADR-0004 裸数据）。
pub(crate) fn session_response(
    status: StatusCode,
    state: &AppState,
    user: &User,
    tokens: &SessionTokens,
) -> Response {
    let mut headers = HeaderMap::new();
    set_access_cookie(&mut headers, &tokens.access, cookie_max_age(state.session.access_ttl));
    set_refresh_cookie(&mut headers, &tokens.refresh, cookie_max_age(state.session.refresh_ttl));
    set_csrf_cookie(&mut headers, &tokens.csrf, cookie_max_age(state.session.refresh_ttl));
    (status, headers, Json(user)).into_response()
}
