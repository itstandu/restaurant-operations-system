#!/bin/bash
# ============================================
# Initialize PostgreSQL Read Replica
# ============================================
# This script sets up streaming replication
# from the primary PostgreSQL server.
# ============================================

set -e

PGDATA="/var/lib/postgresql/data"
PRIMARY_HOST="${PRIMARY_HOST:-postgres-primary}"
PRIMARY_PORT="${PRIMARY_PORT:-5432}"
REPLICATION_USER="${REPLICATION_USER:-replicator}"
REPLICATION_PASSWORD="${REPLICATION_PASSWORD:-replicator_pass}"

echo "=== Initializing PostgreSQL Read Replica ==="
echo "Primary Host: ${PRIMARY_HOST}"
echo "Primary Port: ${PRIMARY_PORT}"

# Wait for primary to be ready
echo "Waiting for primary server to be ready..."
until pg_isready -h "${PRIMARY_HOST}" -p "${PRIMARY_PORT}" -U "${REPLICATION_USER}"; do
  echo "Primary is not ready yet. Retrying in 2 seconds..."
  sleep 2
done
echo "Primary server is ready."

# Check if data directory is already initialized
if [ -f "${PGDATA}/PG_VERSION" ]; then
  echo "Data directory already exists. Checking if it's a valid replica..."
  if [ -f "${PGDATA}/standby.signal" ]; then
    echo "Replica is already initialized. Starting normally."
    exit 0
  fi
  echo "Removing stale data directory for fresh base backup..."
  rm -rf "${PGDATA}"/*
fi

# Take base backup from primary
echo "Taking base backup from primary..."
PGPASSWORD="${REPLICATION_PASSWORD}" pg_basebackup \
  -h "${PRIMARY_HOST}" \
  -p "${PRIMARY_PORT}" \
  -U "${REPLICATION_USER}" \
  -D "${PGDATA}" \
  -Fp -Xs -P -R

# Create standby.signal file (PostgreSQL 12+)
touch "${PGDATA}/standby.signal"

# Configure primary connection info
cat >> "${PGDATA}/postgresql.auto.conf" <<EOF

# Replication settings (auto-configured)
primary_conninfo = 'host=${PRIMARY_HOST} port=${PRIMARY_PORT} user=${REPLICATION_USER} password=${REPLICATION_PASSWORD} application_name=replica1'
primary_slot_name = 'replica1_slot'
EOF

# Copy replica-specific config
if [ -f /etc/postgresql/postgresql.replica.conf ]; then
  cp /etc/postgresql/postgresql.replica.conf "${PGDATA}/postgresql.conf"
fi

echo "=== Replica initialization complete ==="
echo "The replica will start streaming from primary on startup."
