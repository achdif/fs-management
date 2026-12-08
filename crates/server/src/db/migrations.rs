use tracing::info;

use crate::db::surreal::DbConnection;

// Flow 1 — Pre-Book & Follow-up (Database_Flow_1_v2.0)
// Idempotent: aman dijalankan berulang di setiap startup.
pub async fn run_flow1_migration(db: &DbConnection) -> Result<(), surrealdb::Error> {
    let mut migration = db
        .query(
            "DEFINE TABLE IF NOT EXISTS pre_book_opportunity SCHEMALESS;
             DEFINE INDEX IF NOT EXISTS pre_book_uuid_idx ON TABLE pre_book_opportunity FIELDS uuid UNIQUE;
             DEFINE INDEX IF NOT EXISTS pre_book_customer_idx ON TABLE pre_book_opportunity FIELDS customer_id;
             DEFINE INDEX IF NOT EXISTS pre_book_created_by_idx ON TABLE pre_book_opportunity FIELDS created_by;
             DEFINE INDEX IF NOT EXISTS pre_book_created_at_idx ON TABLE pre_book_opportunity FIELDS created_at;

             DEFINE TABLE IF NOT EXISTS follow_up_activity SCHEMALESS;
             DEFINE INDEX IF NOT EXISTS follow_up_uuid_idx ON TABLE follow_up_activity FIELDS uuid UNIQUE;
             DEFINE INDEX IF NOT EXISTS follow_up_prebook_idx ON TABLE follow_up_activity FIELDS pre_book_id;
             DEFINE INDEX IF NOT EXISTS follow_up_scheduled_idx ON TABLE follow_up_activity FIELDS scheduled_at;
             DEFINE INDEX IF NOT EXISTS follow_up_activity_at_idx ON TABLE follow_up_activity FIELDS activity_at;",
        )
        .await?;
    let _: surrealdb::types::Value = migration.take(0)?;
    info!("Flow 1 schema migration applied (pre_book_opportunity + follow_up_activity)");
    Ok(())
}

// Flow 2 — Booking & Operational Planning (database_flow_2.md)
// Idempotent: aman dijalankan berulang di setiap startup.
pub async fn run_flow2_migration(db: &DbConnection) -> Result<(), surrealdb::Error> {
    let mut migration = db
        .query(
            "DEFINE TABLE IF NOT EXISTS booking SCHEMALESS;
             DEFINE INDEX IF NOT EXISTS booking_uuid_idx ON TABLE booking FIELDS uuid UNIQUE;
             DEFINE INDEX IF NOT EXISTS booking_prebook_idx ON TABLE booking FIELDS pre_book_id;
             DEFINE INDEX IF NOT EXISTS booking_created_by_idx ON TABLE booking FIELDS created_by;
             DEFINE INDEX IF NOT EXISTS booking_created_at_idx ON TABLE booking FIELDS created_at;

             DEFINE TABLE IF NOT EXISTS operational_requirement SCHEMALESS;
             DEFINE INDEX IF NOT EXISTS opreq_uuid_idx ON TABLE operational_requirement FIELDS uuid UNIQUE;
             DEFINE INDEX IF NOT EXISTS opreq_active_idx ON TABLE operational_requirement FIELDS is_active;

             DEFINE TABLE IF NOT EXISTS operational_activity_requirement SCHEMALESS;
             DEFINE INDEX IF NOT EXISTS opactreq_uuid_idx ON TABLE operational_activity_requirement FIELDS uuid UNIQUE;
             DEFINE INDEX IF NOT EXISTS opactreq_opreq_idx ON TABLE operational_activity_requirement FIELDS operational_requirement_id;

             DEFINE TABLE IF NOT EXISTS smart_booking_result SCHEMALESS;
             DEFINE INDEX IF NOT EXISTS sbr_uuid_idx ON TABLE smart_booking_result FIELDS uuid UNIQUE;
             DEFINE INDEX IF NOT EXISTS sbr_booking_idx ON TABLE smart_booking_result FIELDS booking_id;
             DEFINE INDEX IF NOT EXISTS sbr_created_at_idx ON TABLE smart_booking_result FIELDS created_at;

             DEFINE TABLE IF NOT EXISTS smart_booking_issue SCHEMALESS;
             DEFINE INDEX IF NOT EXISTS sbi_uuid_idx ON TABLE smart_booking_issue FIELDS uuid UNIQUE;
             DEFINE INDEX IF NOT EXISTS sbi_result_idx ON TABLE smart_booking_issue FIELDS smart_booking_result_id;

             DEFINE TABLE IF NOT EXISTS operational_plan SCHEMALESS;
             DEFINE INDEX IF NOT EXISTS opplan_uuid_idx ON TABLE operational_plan FIELDS uuid UNIQUE;
             DEFINE INDEX IF NOT EXISTS opplan_booking_idx ON TABLE operational_plan FIELDS booking_id UNIQUE;
             DEFINE INDEX IF NOT EXISTS opplan_status_idx ON TABLE operational_plan FIELDS status;

             DEFINE TABLE IF NOT EXISTS planned_activity SCHEMALESS;
             DEFINE INDEX IF NOT EXISTS pact_uuid_idx ON TABLE planned_activity FIELDS uuid UNIQUE;
             DEFINE INDEX IF NOT EXISTS pact_plan_idx ON TABLE planned_activity FIELDS operational_plan_id;
             DEFINE INDEX IF NOT EXISTS pact_date_idx ON TABLE planned_activity FIELDS activity_date;

             DEFINE TABLE IF NOT EXISTS planned_activity_organization_user SCHEMALESS;
             DEFINE INDEX IF NOT EXISTS pau_uuid_idx ON TABLE planned_activity_organization_user FIELDS uuid UNIQUE;
             DEFINE INDEX IF NOT EXISTS pau_activity_idx ON TABLE planned_activity_organization_user FIELDS planned_activity_id;
             DEFINE INDEX IF NOT EXISTS pau_user_idx ON TABLE planned_activity_organization_user FIELDS organization_user_id;

             DEFINE TABLE IF NOT EXISTS operational_plan_validation SCHEMALESS;
             DEFINE INDEX IF NOT EXISTS opval_uuid_idx ON TABLE operational_plan_validation FIELDS uuid UNIQUE;
             DEFINE INDEX IF NOT EXISTS opval_plan_idx ON TABLE operational_plan_validation FIELDS operational_plan_id;
             DEFINE INDEX IF NOT EXISTS opval_validated_at_idx ON TABLE operational_plan_validation FIELDS validated_at;",
        )
        .await?;
    let _: surrealdb::types::Value = migration.take(0)?;
    info!("Flow 2 schema migration applied (booking + operational planning)");
    Ok(())
}
