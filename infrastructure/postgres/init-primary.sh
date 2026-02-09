#!/bin/bash
# ============================================
# Initialize PostgreSQL Primary for Replication
# ============================================
# Creates replication user and slot
# ============================================

set -e

REPLICATION_USER="${REPLICATION_USER:-replicator}"
REPLICATION_PASSWORD="${REPLICATION_PASSWORD:-replicator_pass}"

echo "=== Setting up Primary for Replication ==="

# Create replication user
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  -- Create replication user if not exists
  DO \$\$
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${REPLICATION_USER}') THEN
      CREATE ROLE ${REPLICATION_USER} WITH REPLICATION LOGIN PASSWORD '${REPLICATION_PASSWORD}';
      RAISE NOTICE 'Replication user created: ${REPLICATION_USER}';
    ELSE
      RAISE NOTICE 'Replication user already exists: ${REPLICATION_USER}';
    END IF;
  END
  \$\$;

  -- Create replication slot if not exists
  SELECT CASE
    WHEN NOT EXISTS (SELECT 1 FROM pg_replication_slots WHERE slot_name = 'replica1_slot')
    THEN pg_create_physical_replication_slot('replica1_slot')
    ELSE NULL
  END;
EOSQL

echo "=== Primary replication setup complete ==="
echo "Replication user: ${REPLICATION_USER}"
echo "Replication slot: replica1_slot"
