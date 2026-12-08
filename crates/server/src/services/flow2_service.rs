use chrono::{NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use surrealdb::types::{RecordId, SurrealValue};
use uuid::Uuid;

use crate::db::surreal::DbConnection;
use crate::error::AppError;

const VALID_BOOKING_LIST_STATUSES: [&str; 3] = ["all", "draft", "ready"];

// ---------- DB records ----------

#[derive(Debug, Clone, Serialize, Deserialize, SurrealValue)]
#[surreal(crate = "surrealdb::types")]
pub struct Booking {
    pub id: Option<RecordId>,
    pub uuid: String,
    pub booking_number: String,
    pub pre_book_id: Option<String>,
    pub customer_id: String,
    pub service_name: Option<String>,
    pub booking_date: Option<String>,
    pub booking_time: Option<String>,
    pub service_duration_minutes: Option<i64>,
    pub quantity: Option<i64>,
    pub customer_requirement: Option<String>,
    pub special_requirement: Option<String>,
    pub operational_requirement_id: Option<String>,
    pub status: String,
    pub created_by: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, SurrealValue)]
#[surreal(crate = "surrealdb::types")]
pub struct OperationalRequirement {
    pub id: Option<RecordId>,
    pub uuid: String,
    pub name: String,
    pub note: Option<String>,
    pub is_active: bool,
    pub created_by: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, SurrealValue)]
#[surreal(crate = "surrealdb::types")]
pub struct OperationalActivityRequirement {
    pub id: Option<RecordId>,
    pub uuid: String,
    pub operational_requirement_id: String,
    pub activity_name: String,
    pub minimum_duration_minutes: Option<i64>,
    pub completion_deadline_offset_days: Option<i64>,
    pub minimum_personnel: Option<i64>,
    pub note: Option<String>,
    pub created_by: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, SurrealValue)]
#[surreal(crate = "surrealdb::types")]
pub struct SmartBookingResult {
    pub id: Option<RecordId>,
    pub uuid: String,
    pub booking_id: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, SurrealValue)]
#[surreal(crate = "surrealdb::types")]
pub struct SmartBookingIssue {
    pub id: Option<RecordId>,
    pub uuid: String,
    pub smart_booking_result_id: String,
    pub issue_type: String,
    pub severity: String,
    pub note: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, SurrealValue)]
#[surreal(crate = "surrealdb::types")]
pub struct OperationalPlan {
    pub id: Option<RecordId>,
    pub uuid: String,
    pub booking_id: String,
    pub status: String,
    pub note: Option<String>,
    pub ready_at: Option<String>,
    pub ready_by: Option<String>,
    pub created_by: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, SurrealValue)]
#[surreal(crate = "surrealdb::types")]
pub struct PlannedActivity {
    pub id: Option<RecordId>,
    pub uuid: String,
    pub operational_plan_id: String,
    pub activity_name: String,
    pub activity_date: String,
    pub start_time: String,
    pub end_time: Option<String>,
    pub distance_km: Option<f64>,
    pub estimated_travel_duration_minutes: Option<i64>,
    pub note: Option<String>,
    pub created_by: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, SurrealValue)]
#[surreal(crate = "surrealdb::types")]
pub struct PlannedActivityOrganizationUser {
    pub id: Option<RecordId>,
    pub uuid: String,
    pub planned_activity_id: String,
    pub organization_user_id: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, SurrealValue)]
#[surreal(crate = "surrealdb::types")]
pub struct OperationalPlanValidation {
    pub id: Option<RecordId>,
    pub uuid: String,
    pub operational_plan_id: String,
    pub validation_status: String,
    pub note: Option<String>,
    pub validated_at: String,
    pub validated_by: Option<String>,
}

// ---------- Payloads ----------

#[derive(Debug, Deserialize)]
pub struct ConvertBookingPayload {
    pub service_name: Option<String>,
    pub booking_date: Option<String>,
    pub booking_time: Option<String>,
    pub service_duration_minutes: Option<i64>,
    pub quantity: Option<i64>,
    pub customer_requirement: Option<String>,
    pub special_requirement: Option<String>,
    pub operational_requirement_id: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateBookingPayload {
    pub service_name: Option<String>,
    pub booking_date: Option<String>,
    pub booking_time: Option<String>,
    pub service_duration_minutes: Option<i64>,
    pub quantity: Option<i64>,
    pub customer_requirement: Option<String>,
    pub special_requirement: Option<String>,
    pub operational_requirement_id: Option<String>,
    pub status: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ActivityRequirementPayload {
    pub activity_name: String,
    pub minimum_duration_minutes: Option<i64>,
    pub completion_deadline_offset_days: Option<i64>,
    pub minimum_personnel: Option<i64>,
    pub note: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateOperationalRequirementPayload {
    pub name: String,
    pub note: Option<String>,
    pub is_active: Option<bool>,
    pub activities: Option<Vec<ActivityRequirementPayload>>,
}

#[derive(Debug, Deserialize)]
pub struct PlannedActivityPayload {
    pub activity_name: String,
    pub activity_date: String,
    pub start_time: String,
    pub end_time: Option<String>,
    pub distance_km: Option<f64>,
    pub estimated_travel_duration_minutes: Option<i64>,
    pub note: Option<String>,
    pub organization_user_ids: Option<Vec<String>>,
}

#[derive(Debug, Deserialize)]
pub struct UpsertPlanPayload {
    pub note: Option<String>,
    pub activities: Option<Vec<PlannedActivityPayload>>,
}

#[derive(Debug, Deserialize)]
pub struct ValidatePlanPayload {
    pub note: Option<String>,
}

// ---------- Helpers ----------

fn now_rfc3339() -> String {
    Utc::now().to_rfc3339()
}

fn compact_json(mut content: Value) -> Value {
    if let Some(obj) = content.as_object_mut() {
        obj.retain(|_, v| !v.is_null());
    }
    content
}

fn validate_date(value: &str) -> Result<(), AppError> {
    NaiveDate::parse_from_str(value, "%Y-%m-%d")
        .map(|_| ())
        .map_err(|_| AppError::BadRequest(format!("Invalid activity_date '{}', use YYYY-MM-DD", value)))
}

fn validate_time(value: &str) -> Result<(), AppError> {
    chrono::NaiveTime::parse_from_str(value, "%H:%M")
        .map(|_| ())
        .map_err(|_| AppError::BadRequest(format!("Invalid time '{}', use HH:MM", value)))
}

// ---------- DB fetch helpers ----------

async fn fetch_booking(db: &DbConnection, uuid: &str, created_by: &str) -> Result<Booking, AppError> {
    let mut res = db
        .query("SELECT * FROM booking WHERE uuid = $uuid AND created_by = $cb LIMIT 1")
        .bind(("uuid".to_string(), uuid.to_string()))
        .bind(("cb".to_string(), created_by.to_string()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let rows: Vec<Booking> = res
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    rows.into_iter()
        .next()
        .ok_or_else(|| AppError::NotFound("Booking not found".into()))
}

async fn fetch_plan_by_booking(db: &DbConnection, booking_uuid: &str) -> Result<Option<OperationalPlan>, AppError> {
    let mut res = db
        .query("SELECT * FROM operational_plan WHERE booking_id = $bid LIMIT 1")
        .bind(("bid".to_string(), booking_uuid.to_string()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let rows: Vec<OperationalPlan> = res
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    Ok(rows.into_iter().next())
}

async fn fetch_activities_for_plan(db: &DbConnection, plan_uuid: &str) -> Result<Vec<PlannedActivity>, AppError> {
    let mut res = db
        .query("SELECT * FROM planned_activity WHERE operational_plan_id = $pid ORDER BY activity_date ASC, start_time ASC")
        .bind(("pid".to_string(), plan_uuid.to_string()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    res.take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))
}

async fn fetch_staff_for_activities(db: &DbConnection, activity_uuids: &[String]) -> Result<Vec<PlannedActivityOrganizationUser>, AppError> {
    if activity_uuids.is_empty() {
        return Ok(vec![]);
    }
    let mut res = db
        .query("SELECT * FROM planned_activity_organization_user WHERE planned_activity_id IN $ids")
        .bind(("ids".to_string(), activity_uuids.to_vec()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    res.take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))
}

async fn fetch_validations_for_plan(db: &DbConnection, plan_uuid: &str) -> Result<Vec<OperationalPlanValidation>, AppError> {
    let mut res = db
        .query("SELECT * FROM operational_plan_validation WHERE operational_plan_id = $pid ORDER BY validated_at DESC")
        .bind(("pid".to_string(), plan_uuid.to_string()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    res.take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))
}

async fn fetch_latest_smart_booking(db: &DbConnection, booking_uuid: &str) -> Result<Option<(SmartBookingResult, Vec<SmartBookingIssue>)>, AppError> {
    let mut res = db
        .query("SELECT * FROM smart_booking_result WHERE booking_id = $bid ORDER BY created_at DESC LIMIT 1")
        .bind(("bid".to_string(), booking_uuid.to_string()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let results: Vec<SmartBookingResult> = res
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let Some(result) = results.into_iter().next() else {
        return Ok(None);
    };
    let result_uuid = result.uuid.clone();
    let mut ires = db
        .query("SELECT * FROM smart_booking_issue WHERE smart_booking_result_id = $rid")
        .bind(("rid".to_string(), result_uuid.clone()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let issues: Vec<SmartBookingIssue> = ires
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    Ok(Some((result, issues)))
}

async fn fetch_activity_requirements(db: &DbConnection, opreq_uuid: &str) -> Result<Vec<OperationalActivityRequirement>, AppError> {
    let mut res = db
        .query("SELECT * FROM operational_activity_requirement WHERE operational_requirement_id = $rid")
        .bind(("rid".to_string(), opreq_uuid.to_string()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    res.take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))
}

// ---------- JSON builders ----------

fn booking_json(b: &Booking, plan_status: Option<&str>) -> Value {
    json!({
        "id": b.uuid,
        "booking_number": b.booking_number,
        "pre_book_id": b.pre_book_id,
        "customer_id": b.customer_id,
        "service_name": b.service_name,
        "booking_date": b.booking_date,
        "booking_time": b.booking_time,
        "service_duration_minutes": b.service_duration_minutes,
        "quantity": b.quantity,
        "customer_requirement": b.customer_requirement,
        "special_requirement": b.special_requirement,
        "operational_requirement_id": b.operational_requirement_id,
        "status": b.status,
        "plan_status": plan_status,
        "created_by": b.created_by,
        "created_at": b.created_at,
        "updated_at": b.updated_at,
    })
}

fn activity_json(a: &PlannedActivity, staff: &[String]) -> Value {
    json!({
        "id": a.uuid,
        "operational_plan_id": a.operational_plan_id,
        "activity_name": a.activity_name,
        "activity_date": a.activity_date,
        "start_time": a.start_time,
        "end_time": a.end_time,
        "distance_km": a.distance_km,
        "estimated_travel_duration_minutes": a.estimated_travel_duration_minutes,
        "note": a.note,
        "organization_user_ids": staff,
        "created_at": a.created_at,
        "updated_at": a.updated_at,
    })
}

fn plan_json(
    plan: &OperationalPlan,
    activities: &[PlannedActivity],
    staff_map: &std::collections::HashMap<String, Vec<String>>,
    validations: &[OperationalPlanValidation],
) -> Value {
    let latest_validation = validations.first();
    let validation_outdated = match (latest_validation, plan.updated_at.as_str()) {
        (Some(v), updated) => v.validated_at < updated.to_string(),
        _ => false,
    };
    json!({
        "id": plan.uuid,
        "booking_id": plan.booking_id,
        "status": plan.status,
        "note": plan.note,
        "ready_at": plan.ready_at,
        "ready_by": plan.ready_by,
        "created_at": plan.created_at,
        "updated_at": plan.updated_at,
        "activities": activities
            .iter()
            .map(|a| activity_json(a, staff_map.get(&a.uuid).cloned().unwrap_or_default().as_slice()))
            .collect::<Vec<_>>(),
        "latest_validation": latest_validation.map(|v| json!({
            "id": v.uuid,
            "validation_status": v.validation_status,
            "note": v.note,
            "validated_at": v.validated_at,
            "validated_by": v.validated_by,
        })),
        "validation_outdated": validation_outdated,
        "validation_count": validations.len(),
    })
}

fn opreq_json(r: &OperationalRequirement, activities: &[OperationalActivityRequirement]) -> Value {
    json!({
        "id": r.uuid,
        "name": r.name,
        "note": r.note,
        "is_active": r.is_active,
        "created_at": r.created_at,
        "updated_at": r.updated_at,
        "activities": activities
            .iter()
            .map(|a| json!({
                "id": a.uuid,
                "activity_name": a.activity_name,
                "minimum_duration_minutes": a.minimum_duration_minutes,
                "completion_deadline_offset_days": a.completion_deadline_offset_days,
                "minimum_personnel": a.minimum_personnel,
                "note": a.note,
            }))
            .collect::<Vec<_>>(),
    })
}

// ---------- Service functions ----------

// Convert pre-book → booking (prasyarat Flow 2; melengkapi stub Flow 1)
pub async fn convert_pre_book_to_booking(
    db: &DbConnection,
    pre_book_uuid: &str,
    payload: ConvertBookingPayload,
    created_by: &str,
) -> Result<Value, AppError> {
    // Pastikan pre-book ada & milik user
    let mut res = db
        .query("SELECT * FROM pre_book_opportunity WHERE uuid = $uuid AND created_by = $cb LIMIT 1")
        .bind(("uuid".to_string(), pre_book_uuid.to_string()))
        .bind(("cb".to_string(), created_by.to_string()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let pre_books: Vec<Value> = res
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    if pre_books.is_empty() {
        return Err(AppError::NotFound("Pre-book not found".into()));
    }

    // Cegah double convert
    let mut dup = db
        .query("SELECT uuid FROM booking WHERE pre_book_id = $pid LIMIT 1")
        .bind(("pid".to_string(), pre_book_uuid.to_string()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let dups: Vec<Value> = dup
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    if !dups.is_empty() {
        return Err(AppError::Conflict("Pre-book already converted to a booking".into()));
    }

    if let Some(d) = &payload.booking_date {
        validate_date(d)?;
    }
    if let Some(q) = payload.quantity {
        if q < 1 {
            return Err(AppError::BadRequest("quantity must be >= 1".into()));
        }
    }

    // booking_number: hitung existing + 1, format #NNNN
    let mut count_res = db
        .query("SELECT count() AS total FROM booking GROUP ALL")
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let count_rows: Vec<Value> = count_res
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let total = count_rows
        .first()
        .and_then(|r| r.get("total"))
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    let booking_number = format!("#{}", total + 1001);

    let now = now_rfc3339();
    let content = compact_json(json!({
        "uuid": Uuid::new_v4().to_string(),
        "booking_number": booking_number,
        "pre_book_id": pre_book_uuid,
        "customer_id": pre_books[0].get("customer_id").and_then(|v| v.as_str()).unwrap_or(""),
        "service_name": payload.service_name,
        "booking_date": payload.booking_date,
        "booking_time": payload.booking_time,
        "service_duration_minutes": payload.service_duration_minutes,
        "quantity": payload.quantity,
        "customer_requirement": payload.customer_requirement,
        "special_requirement": payload.special_requirement,
        "operational_requirement_id": payload.operational_requirement_id,
        "status": "active",
        "created_by": created_by,
        "created_at": now,
        "updated_at": now,
    }));

    let created: Option<Booking> = db
        .create("booking")
        .content(content)
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let b = created.ok_or_else(|| AppError::Internal("Failed to create booking".into()))?;
    Ok(json!({ "booking": booking_json(&b, None) }))
}

// SR-F2-001/002/003: List bookings
pub async fn list_bookings(
    db: &DbConnection,
    created_by: &str,
    status: Option<&str>,
    limit: usize,
    offset: usize,
) -> Result<Value, AppError> {
    if let Some(s) = status {
        if !VALID_BOOKING_LIST_STATUSES.contains(&s) {
            return Err(AppError::BadRequest(format!(
                "Invalid status '{}'. Allowed: {}",
                s,
                VALID_BOOKING_LIST_STATUSES.join(", ")
            )));
        }
    }

    let mut res = db
        .query("SELECT * FROM booking WHERE created_by = $cb ORDER BY created_at DESC")
        .bind(("cb".to_string(), created_by.to_string()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let bookings: Vec<Booking> = res
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;

    if bookings.is_empty() {
        return Ok(json!({ "items": [], "total": 0, "limit": limit, "offset": offset }));
    }

    let uuids: Vec<String> = bookings.iter().map(|b| b.uuid.clone()).collect();
    let mut pres = db
        .query("SELECT * FROM operational_plan WHERE booking_id IN $ids")
        .bind(("ids".to_string(), uuids))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let plans: Vec<OperationalPlan> = pres
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let plan_by_booking: std::collections::HashMap<String, String> = plans
        .iter()
        .map(|p| (p.booking_id.clone(), p.status.clone()))
        .collect();

    let mut items: Vec<Value> = Vec::new();
    for b in &bookings {
        let plan_status = plan_by_booking.get(&b.uuid).map(|s| s.as_str());
        if let Some(s) = status {
            let effective = plan_status.unwrap_or("draft");
            if s != "all" && effective != s {
                continue;
            }
        }
        items.push(booking_json(b, plan_status));
    }

    let total = items.len();
    let page: Vec<Value> = items.into_iter().skip(offset).take(limit).collect();
    Ok(json!({
        "items": page,
        "total": total,
        "limit": limit,
        "offset": offset,
    }))
}

// Booking detail + plan + smart booking latest
pub async fn get_booking_detail(
    db: &DbConnection,
    uuid: &str,
    created_by: &str,
) -> Result<Value, AppError> {
    let b = fetch_booking(db, uuid, created_by).await?;
    let plan = fetch_plan_by_booking(db, &b.uuid).await?;
    let smart = fetch_latest_smart_booking(db, &b.uuid).await?;

    let mut detail = booking_json(&b, plan.as_ref().map(|p| p.status.as_str()));
    detail["plan"] = match &plan {
        Some(p) => {
            let activities = fetch_activities_for_plan(db, &p.uuid).await?;
            let uuids: Vec<String> = activities.iter().map(|a| a.uuid.clone()).collect();
            let staff_rows = fetch_staff_for_activities(db, &uuids).await?;
            let mut staff_map: std::collections::HashMap<String, Vec<String>> = std::collections::HashMap::new();
            for s in staff_rows {
                staff_map
                    .entry(s.planned_activity_id.clone())
                    .or_default()
                    .push(s.organization_user_id.clone());
            }
            let validations = fetch_validations_for_plan(db, &p.uuid).await?;
            plan_json(p, &activities, &staff_map, &validations)
        }
        None => Value::Null,
    };
    detail["smart_booking"] = match &smart {
        Some((r, issues)) => json!({
            "id": r.uuid,
            "created_at": r.created_at,
            "issues": issues.iter().map(|i| json!({
                "id": i.uuid,
                "issue_type": i.issue_type,
                "severity": i.severity,
                "note": i.note,
            })).collect::<Vec<_>>(),
        }),
        None => Value::Null,
    };

    Ok(json!({ "booking": detail }))
}

// Update booking fields (incl. assign operational_requirement)
pub async fn update_booking(
    db: &DbConnection,
    uuid: &str,
    payload: UpdateBookingPayload,
    created_by: &str,
) -> Result<Value, AppError> {
    let b = fetch_booking(db, uuid, created_by).await?;
    if let Some(d) = &payload.booking_date {
        validate_date(d)?;
    }
    if let Some(s) = &payload.status {
        if s != "active" && s != "cancelled" {
            return Err(AppError::BadRequest("status must be 'active' or 'cancelled'".into()));
        }
    }

    let now = now_rfc3339();
    let content = compact_json(json!({
        "uuid": b.uuid,
        "booking_number": b.booking_number,
        "pre_book_id": b.pre_book_id,
        "customer_id": b.customer_id,
        "service_name": payload.service_name.or(b.service_name.clone()),
        "booking_date": payload.booking_date.or(b.booking_date.clone()),
        "booking_time": payload.booking_time.or(b.booking_time.clone()),
        "service_duration_minutes": payload.service_duration_minutes.or(b.service_duration_minutes),
        "quantity": payload.quantity.or(b.quantity),
        "customer_requirement": payload.customer_requirement.or(b.customer_requirement.clone()),
        "special_requirement": payload.special_requirement.or(b.special_requirement.clone()),
        "operational_requirement_id": payload.operational_requirement_id.or(b.operational_requirement_id.clone()),
        "status": payload.status.unwrap_or_else(|| b.status.clone()),
        "created_by": b.created_by,
        "created_at": b.created_at,
        "updated_at": now,
    }));

    let mut res = db
        .query("UPDATE booking CONTENT $content WHERE uuid = $uuid")
        .bind(("content".to_string(), content))
        .bind(("uuid".to_string(), b.uuid.clone()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let _: Vec<Booking> = res
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;

    let updated = fetch_booking(db, &b.uuid, created_by).await?;
    let plan = fetch_plan_by_booking(db, &updated.uuid).await?;
    Ok(json!({ "booking": booking_json(&updated, plan.as_ref().map(|p| p.status.as_str())) }))
}

// SR-F2-004 s/d SR-F2-007: Smart Booking analysis → result + issues (non-blocking)
pub async fn run_smart_booking(
    db: &DbConnection,
    booking_uuid: &str,
    created_by: &str,
) -> Result<Value, AppError> {
    let b = fetch_booking(db, booking_uuid, created_by).await?;

    let mut issues: Vec<(String, String, String)> = Vec::new(); // (type, severity, note)

    if b.operational_requirement_id.is_none() {
        issues.push((
            "REQUIREMENT_NOT_AVAILABLE".into(),
            "warning".into(),
            "Operational requirement belum ditetapkan untuk booking ini".into(),
        ));
    }
    if b.special_requirement.as_deref().map(|s| !s.trim().is_empty()).unwrap_or(false) {
        issues.push((
            "SPECIAL_REQUIREMENT".into(),
            "info".into(),
            format!("Special requirement: {}", b.special_requirement.clone().unwrap_or_default()),
        ));
    }
    if let Some(q) = b.quantity {
        if q > 1 {
            issues.push((
                "QUANTITY_MISMATCH".into(),
                "warning".into(),
                format!("Quantity {} — pastikan kebutuhan operasional mencakup semua unit", q),
            ));
        }
    }
    if let Some(d) = &b.booking_date {
        if let Ok(nd) = NaiveDate::parse_from_str(d, "%Y-%m-%d") {
            let today = Utc::now().date_naive();
            if nd < today {
                issues.push((
                    "OPERATIONAL_SCHEDULE_CONFLICT".into(),
                    "warning".into(),
                    "Booking date sudah lewat — periksa jadwal operasional".into(),
                ));
            }
        }
    }
    if b.service_duration_minutes.is_none() {
        issues.push((
            "REQUIREMENT_NOT_AVAILABLE".into(),
            "info".into(),
            "Service duration belum diisi".into(),
        ));
    }

    let now = now_rfc3339();
    let result_uuid = Uuid::new_v4().to_string();
    let result_content = json!({
        "uuid": result_uuid,
        "booking_id": b.uuid,
        "created_at": now,
    });
    let created: Option<SmartBookingResult> = db
        .create("smart_booking_result")
        .content(result_content)
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let result = created.ok_or_else(|| AppError::Internal("Failed to create smart booking result".into()))?;

    let mut issue_jsons = Vec::new();
    for (issue_type, severity, note) in issues {
        let iu = Uuid::new_v4().to_string();
        let ic = json!({
            "uuid": iu,
            "smart_booking_result_id": result.uuid,
            "issue_type": issue_type,
            "severity": severity,
            "note": note,
        });
        let _: Option<SmartBookingIssue> = db
            .create("smart_booking_issue")
            .content(ic)
            .await
            .map_err(|e| AppError::DatabaseError(e.to_string()))?;
        issue_jsons.push(json!({ "issue_type": issue_type }));
    }

    Ok(json!({
        "smart_booking": {
            "id": result.uuid,
            "booking_id": result.booking_id,
            "created_at": result.created_at,
            "issue_count": issue_jsons.len(),
        }
    }))
}

// SR-F2-008 s/d SR-F2-011: List operational requirements (master) + activity requirements
pub async fn list_operational_requirements(db: &DbConnection) -> Result<Value, AppError> {
    let mut res = db
        .query("SELECT * FROM operational_requirement ORDER BY created_at DESC")
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let reqs: Vec<OperationalRequirement> = res
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;

    let mut items = Vec::new();
    for r in &reqs {
        let acts = fetch_activity_requirements(db, &r.uuid).await?;
        items.push(opreq_json(r, &acts));
    }
    Ok(json!({ "items": items, "total": items.len() }))
}

// Create operational requirement master + activity requirements
pub async fn create_operational_requirement(
    db: &DbConnection,
    payload: CreateOperationalRequirementPayload,
    created_by: &str,
) -> Result<Value, AppError> {
    if payload.name.trim().is_empty() {
        return Err(AppError::BadRequest("name is required".into()));
    }
    let now = now_rfc3339();
    let req_uuid = Uuid::new_v4().to_string();
    let content = json!({
        "uuid": req_uuid,
        "name": payload.name,
        "note": payload.note,
        "is_active": payload.is_active.unwrap_or(true),
        "created_by": created_by,
        "created_at": now,
        "updated_at": now,
    });
    let created: Option<OperationalRequirement> = db
        .create("operational_requirement")
        .content(content)
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let r = created.ok_or_else(|| AppError::Internal("Failed to create operational requirement".into()))?;

    if let Some(activities) = payload.activities {
        for a in activities {
            if a.activity_name.trim().is_empty() {
                continue;
            }
            let ac = json!({
                "uuid": Uuid::new_v4().to_string(),
                "operational_requirement_id": r.uuid,
                "activity_name": a.activity_name,
                "minimum_duration_minutes": a.minimum_duration_minutes,
                "completion_deadline_offset_days": a.completion_deadline_offset_days,
                "minimum_personnel": a.minimum_personnel,
                "note": a.note,
                "created_by": created_by,
                "created_at": now,
                "updated_at": now,
            });
            let _: Option<OperationalActivityRequirement> = db
                .create("operational_activity_requirement")
                .content(ac)
                .await
                .map_err(|e| AppError::DatabaseError(e.to_string()))?;
        }
    }

    let acts = fetch_activity_requirements(db, &r.uuid).await?;
    Ok(json!({ "operational_requirement": opreq_json(&r, &acts) }))
}

// Get plan for booking (null jika belum ada)
pub async fn get_plan(db: &DbConnection, booking_uuid: &str, created_by: &str) -> Result<Value, AppError> {
    let b = fetch_booking(db, booking_uuid, created_by).await?;
    let plan = fetch_plan_by_booking(db, &b.uuid).await?;
    match plan {
        Some(p) => {
            let activities = fetch_activities_for_plan(db, &p.uuid).await?;
            let uuids: Vec<String> = activities.iter().map(|a| a.uuid.clone()).collect();
            let staff_rows = fetch_staff_for_activities(db, &uuids).await?;
            let mut staff_map: std::collections::HashMap<String, Vec<String>> = std::collections::HashMap::new();
            for s in staff_rows {
                staff_map
                    .entry(s.planned_activity_id.clone())
                    .or_default()
                    .push(s.organization_user_id.clone());
            }
            let validations = fetch_validations_for_plan(db, &p.uuid).await?;
            Ok(json!({ "plan": plan_json(&p, &activities, &staff_map, &validations) }))
        }
        None => Ok(json!({ "plan": Value::Null })),
    }
}

// SR-F2-012 s/d SR-F2-027: Upsert plan + replace activities
pub async fn upsert_plan(
    db: &DbConnection,
    booking_uuid: &str,
    payload: UpsertPlanPayload,
    created_by: &str,
) -> Result<Value, AppError> {
    let b = fetch_booking(db, booking_uuid, created_by).await?;

    if let Some(acts) = &payload.activities {
        for a in acts {
            validate_date(&a.activity_date)?;
            validate_time(&a.start_time)?;
            if let Some(t) = &a.end_time {
                validate_time(t)?;
            }
            if a.activity_name.trim().is_empty() {
                return Err(AppError::BadRequest("activity_name is required".into()));
            }
        }
    }

    let now = now_rfc3339();
    let existing = fetch_plan_by_booking(db, &b.uuid).await?;

    let plan = match existing {
        Some(p) => {
            // Plan READY tetap editable (SR-F2-043); status tidak direset
            let content = compact_json(json!({
                "uuid": p.uuid,
                "booking_id": p.booking_id,
                "status": p.status,
                "note": payload.note.or(p.note.clone()),
                "ready_at": p.ready_at,
                "ready_by": p.ready_by,
                "created_by": p.created_by,
                "created_at": p.created_at,
                "updated_at": now,
            }));
            let mut res = db
                .query("UPDATE operational_plan CONTENT $content WHERE uuid = $uuid")
                .bind(("content".to_string(), content))
                .bind(("uuid".to_string(), p.uuid.clone()))
                .await
                .map_err(|e| AppError::DatabaseError(e.to_string()))?;
            let _: Vec<OperationalPlan> = res
                .take(0)
                .map_err(|e| AppError::DatabaseError(e.to_string()))?;
            fetch_plan_by_booking(db, &b.uuid)
                .await?
                .ok_or_else(|| AppError::Internal("Failed to update plan".into()))?
        }
        None => {
            let content = json!({
                "uuid": Uuid::new_v4().to_string(),
                "booking_id": b.uuid,
                "status": "DRAFT",
                "note": payload.note,
                "created_by": created_by,
                "created_at": now,
                "updated_at": now,
            });
            let created: Option<OperationalPlan> = db
                .create("operational_plan")
                .content(content)
                .await
                .map_err(|e| AppError::DatabaseError(e.to_string()))?;
            created.ok_or_else(|| AppError::Internal("Failed to create plan".into()))?
        }
    };

    // Replace activities hanya jika payload.activities diberikan
    if let Some(acts) = payload.activities {
        // Hapus activities lama + junction staff
        let old = fetch_activities_for_plan(db, &plan.uuid).await?;
        for oa in &old {
            let _: Vec<Value> = db
                .query("DELETE planned_activity_organization_user WHERE planned_activity_id = $aid")
                .bind(("aid".to_string(), oa.uuid.clone()))
                .await
                .map_err(|e| AppError::DatabaseError(e.to_string()))?
                .take(0)
                .map_err(|e| AppError::DatabaseError(e.to_string()))?;
            let _: Vec<Value> = db
                .query("DELETE planned_activity WHERE uuid = $uuid")
                .bind(("uuid".to_string(), oa.uuid.clone()))
                .await
                .map_err(|e| AppError::DatabaseError(e.to_string()))?
                .take(0)
                .map_err(|e| AppError::DatabaseError(e.to_string()))?;
        }

        for a in acts {
            let au = Uuid::new_v4().to_string();
            let ac = compact_json(json!({
                "uuid": au,
                "operational_plan_id": plan.uuid,
                "activity_name": a.activity_name,
                "activity_date": a.activity_date,
                "start_time": a.start_time,
                "end_time": a.end_time,
                "distance_km": a.distance_km,
                "estimated_travel_duration_minutes": a.estimated_travel_duration_minutes,
                "note": a.note,
                "created_by": created_by,
                "created_at": now,
                "updated_at": now,
            }));
            let created_a: Option<PlannedActivity> = db
                .create("planned_activity")
                .content(ac)
                .await
                .map_err(|e| AppError::DatabaseError(e.to_string()))?;
            let pa = created_a.ok_or_else(|| AppError::Internal("Failed to create activity".into()))?;

            if let Some(user_ids) = a.organization_user_ids {
                for uid in user_ids {
                    let sc = json!({
                        "uuid": Uuid::new_v4().to_string(),
                        "planned_activity_id": pa.uuid,
                        "organization_user_id": uid,
                        "created_at": now,
                    });
                    let _: Option<PlannedActivityOrganizationUser> = db
                        .create("planned_activity_organization_user")
                        .content(sc)
                        .await
                        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
                }
            }
        }
    }

    get_plan(db, booking_uuid, created_by).await
}

// SR-F2-030 s/d SR-F2-038: Run validation → simpan history record
pub async fn validate_plan(
    db: &DbConnection,
    booking_uuid: &str,
    payload: ValidatePlanPayload,
    created_by: &str,
) -> Result<Value, AppError> {
    let b = fetch_booking(db, booking_uuid, created_by).await?;
    let plan = fetch_plan_by_booking(db, &b.uuid)
        .await?
        .ok_or_else(|| AppError::NotFound("Operational plan not found".into()))?;

    let activities = fetch_activities_for_plan(db, &plan.uuid).await?;
    let uuids: Vec<String> = activities.iter().map(|a| a.uuid.clone()).collect();
    let staff_rows = fetch_staff_for_activities(db, &uuids).await?;
    let mut staff_count: std::collections::HashMap<String, usize> = std::collections::HashMap::new();
    for s in &staff_rows {
        *staff_count.entry(s.planned_activity_id.clone()).or_default() += 1;
    }

    // Heuristic validasi sederhana (SR-F2-031): requirement vs plan
    let mut findings: Vec<String> = Vec::new();
    if activities.is_empty() {
        findings.push("Plan belum memiliki aktivitas".into());
    }
    for a in &activities {
        let staff = staff_count.get(&a.uuid).copied().unwrap_or(0);
        if staff == 0 {
            findings.push(format!("{}: belum ada staff ditugaskan", a.activity_name));
        }
        if a.end_time.is_none() {
            findings.push(format!("{}: point-time activity (tanpa end time)", a.activity_name));
        }
    }

    let status = if findings.is_empty() { "PASS" } else { "WARNING" };
    let note = if findings.is_empty() {
        payload.note
    } else {
        let joined = findings.join("; ");
        Some(match payload.note {
            Some(n) => format!("{} | {}", joined, n),
            None => joined,
        })
    };

    let now = now_rfc3339();
    let content = json!({
        "uuid": Uuid::new_v4().to_string(),
        "operational_plan_id": plan.uuid,
        "validation_status": status,
        "note": note,
        "validated_at": now,
        "validated_by": created_by,
    });
    let created: Option<OperationalPlanValidation> = db
        .create("operational_plan_validation")
        .content(content)
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let v = created.ok_or_else(|| AppError::Internal("Failed to create validation".into()))?;

    Ok(json!({
        "validation": {
            "id": v.uuid,
            "operational_plan_id": v.operational_plan_id,
            "validation_status": v.validation_status,
            "note": v.note,
            "validated_at": v.validated_at,
            "validated_by": v.validated_by,
        }
    }))
}

// Validation history
pub async fn list_validations(
    db: &DbConnection,
    booking_uuid: &str,
    created_by: &str,
) -> Result<Value, AppError> {
    let b = fetch_booking(db, booking_uuid, created_by).await?;
    let plan = fetch_plan_by_booking(db, &b.uuid)
        .await?
        .ok_or_else(|| AppError::NotFound("Operational plan not found".into()))?;
    let validations = fetch_validations_for_plan(db, &plan.uuid).await?;
    Ok(json!({
        "items": validations.iter().map(|v| json!({
            "id": v.uuid,
            "validation_status": v.validation_status,
            "note": v.note,
            "validated_at": v.validated_at,
            "validated_by": v.validated_by,
        })).collect::<Vec<_>>(),
        "total": validations.len(),
    }))
}

// SR-F2-040 s/d SR-F2-044: Mark plan READY (keputusan user, independen dari validation)
pub async fn mark_plan_ready(
    db: &DbConnection,
    booking_uuid: &str,
    created_by: &str,
) -> Result<Value, AppError> {
    let b = fetch_booking(db, booking_uuid, created_by).await?;
    let plan = fetch_plan_by_booking(db, &b.uuid)
        .await?
        .ok_or_else(|| AppError::NotFound("Operational plan not found".into()))?;

    let now = now_rfc3339();
    let content = json!({
        "uuid": plan.uuid,
        "booking_id": plan.booking_id,
        "status": "READY",
        "note": plan.note,
        "ready_at": now,
        "ready_by": created_by,
        "created_by": plan.created_by,
        "created_at": plan.created_at,
        "updated_at": now,
    });
    let mut res = db
        .query("UPDATE operational_plan CONTENT $content WHERE uuid = $uuid")
        .bind(("content".to_string(), content))
        .bind(("uuid".to_string(), plan.uuid.clone()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let _: Vec<OperationalPlan> = res
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;

    get_plan(db, booking_uuid, created_by).await
}

// Reopen plan → DRAFT (setelah perubahan pasca-READY, SR-F2-044)
pub async fn reopen_plan(
    db: &DbConnection,
    booking_uuid: &str,
    created_by: &str,
) -> Result<Value, AppError> {
    let b = fetch_booking(db, booking_uuid, created_by).await?;
    let plan = fetch_plan_by_booking(db, &b.uuid)
        .await?
        .ok_or_else(|| AppError::NotFound("Operational plan not found".into()))?;

    let now = now_rfc3339();
    let content = json!({
        "uuid": plan.uuid,
        "booking_id": plan.booking_id,
        "status": "DRAFT",
        "note": plan.note,
        "ready_at": plan.ready_at,
        "ready_by": plan.ready_by,
        "created_by": plan.created_by,
        "created_at": plan.created_at,
        "updated_at": now,
    });
    let mut res = db
        .query("UPDATE operational_plan CONTENT $content WHERE uuid = $uuid")
        .bind(("content".to_string(), content))
        .bind(("uuid".to_string(), plan.uuid.clone()))
        .await
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;
    let _: Vec<OperationalPlan> = res
        .take(0)
        .map_err(|e| AppError::DatabaseError(e.to_string()))?;

    get_plan(db, booking_uuid, created_by).await
}
