use axum::{
    extract::{Path, Query, State},
    response::Json,
    routing::{get, post},
    Router,
};
use serde::Deserialize;
use serde_json::Value;

use crate::error::AppError;
use crate::middleware::auth::AuthUser;
use crate::services::flow2_service::{
    self, ConvertBookingPayload, CreateOperationalRequirementPayload, UpdateBookingPayload,
    UpsertPlanPayload, ValidatePlanPayload,
};
use crate::state::AppState;

#[derive(Debug, Deserialize)]
pub struct ListBookingsQuery {
    pub status: Option<String>,
    pub limit: Option<usize>,
    pub offset: Option<usize>,
}

// Convert pre-book → booking (Flow 1 → Flow 2 boundary)
pub async fn convert_pre_book(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Path(uuid): Path<String>,
    Json(payload): Json<ConvertBookingPayload>,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::convert_pre_book_to_booking(&state.db, &uuid, payload, &claims.sub).await?;
    Ok(Json(result))
}

// SR-F2-001/002/003: List bookings
pub async fn list_bookings(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Query(query): Query<ListBookingsQuery>,
) -> Result<Json<Value>, AppError> {
    let limit = query.limit.unwrap_or(20).min(100);
    let offset = query.offset.unwrap_or(0);
    let result = flow2_service::list_bookings(
        &state.db,
        &claims.sub,
        query.status.as_deref(),
        limit,
        offset,
    )
    .await?;
    Ok(Json(result))
}

// Booking detail + plan + smart booking
pub async fn get_booking_detail(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Path(uuid): Path<String>,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::get_booking_detail(&state.db, &uuid, &claims.sub).await?;
    Ok(Json(result))
}

// Update booking fields / assign operational requirement
pub async fn update_booking(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Path(uuid): Path<String>,
    Json(payload): Json<UpdateBookingPayload>,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::update_booking(&state.db, &uuid, payload, &claims.sub).await?;
    Ok(Json(result))
}

// SR-F2-004 s/d SR-F2-007: Smart Booking analysis
pub async fn run_smart_booking(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Path(uuid): Path<String>,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::run_smart_booking(&state.db, &uuid, &claims.sub).await?;
    Ok(Json(result))
}

// SR-F2-008 s/d SR-F2-011: Operational requirements master
pub async fn list_operational_requirements(
    State(state): State<AppState>,
    AuthUser(_claims): AuthUser,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::list_operational_requirements(&state.db).await?;
    Ok(Json(result))
}

pub async fn create_operational_requirement(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Json(payload): Json<CreateOperationalRequirementPayload>,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::create_operational_requirement(&state.db, payload, &claims.sub).await?;
    Ok(Json(result))
}

// Operational plan
pub async fn get_plan(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Path(uuid): Path<String>,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::get_plan(&state.db, &uuid, &claims.sub).await?;
    Ok(Json(result))
}

pub async fn upsert_plan(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Path(uuid): Path<String>,
    Json(payload): Json<UpsertPlanPayload>,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::upsert_plan(&state.db, &uuid, payload, &claims.sub).await?;
    Ok(Json(result))
}

// Plan review / validation
pub async fn validate_plan(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Path(uuid): Path<String>,
    Json(payload): Json<ValidatePlanPayload>,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::validate_plan(&state.db, &uuid, payload, &claims.sub).await?;
    Ok(Json(result))
}

pub async fn list_validations(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Path(uuid): Path<String>,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::list_validations(&state.db, &uuid, &claims.sub).await?;
    Ok(Json(result))
}

// READY lifecycle
pub async fn mark_plan_ready(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Path(uuid): Path<String>,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::mark_plan_ready(&state.db, &uuid, &claims.sub).await?;
    Ok(Json(result))
}

pub async fn reopen_plan(
    State(state): State<AppState>,
    AuthUser(claims): AuthUser,
    Path(uuid): Path<String>,
) -> Result<Json<Value>, AppError> {
    let result = flow2_service::reopen_plan(&state.db, &uuid, &claims.sub).await?;
    Ok(Json(result))
}

pub fn flow2_routes() -> Router<AppState> {
    Router::new()
        .route("/api/v1/pre-books/:id/convert", post(convert_pre_book))
        .route("/api/v1/bookings", get(list_bookings))
        .route(
            "/api/v1/bookings/:id",
            get(get_booking_detail).patch(update_booking),
        )
        .route("/api/v1/bookings/:id/smart-booking", post(run_smart_booking))
        .route(
            "/api/v1/operational-requirements",
            get(list_operational_requirements).post(create_operational_requirement),
        )
        .route("/api/v1/bookings/:id/plan", get(get_plan).put(upsert_plan))
        .route("/api/v1/bookings/:id/plan/validate", post(validate_plan))
        .route("/api/v1/bookings/:id/plan/validations", get(list_validations))
        .route("/api/v1/bookings/:id/plan/ready", post(mark_plan_ready))
        .route("/api/v1/bookings/:id/plan/reopen", post(reopen_plan))
}
