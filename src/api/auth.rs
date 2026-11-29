//! 认证域端点与会话 cookie 约定（§10 保留 v3 姿态：HttpOnly + Secure +
//! `SameSite` 的 access/refresh 分离 cookie）。
//!
//! 本模块只声明端点与共享叶子模块；会话、验证码与口令实现分别在
//! `session`、`codes`、`password` 中。

pub mod change_password;
pub(crate) mod codes;
pub mod delete_confirm;
pub mod delete_request;
pub mod login;
pub mod login_totp;
pub mod logout;
pub(crate) mod password;
pub mod password_reset;
pub mod refresh;
pub mod register;
pub mod resend;
pub(crate) mod session;
pub mod social;
pub mod turnstile;
pub mod verify;
