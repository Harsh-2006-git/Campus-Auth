#!/bin/sh
set -e

: "${RADIUS_SHARED_SECRET:?RADIUS_SHARED_SECRET must be set}"
: "${RADIUS_GATEWAY_SECRET:=${RADIUS_SHARED_SECRET}}"
: "${RADIUS_BACKEND_SUBNET:=172.16.0.0/12}"
: "${RADIUS_GATEWAY_SUBNET:=10.0.0.0/8}"
: "${RADIUS_DB_HOST:=radius-postgres}"
: "${RADIUS_DB_PORT:=5432}"
: "${RADIUS_DB_NAME:=radius_db}"
: "${RADIUS_DB_USER:=radius}"
: "${RADIUS_DB_PASSWORD:?RADIUS_DB_PASSWORD must be set}"

export RADIUS_SHARED_SECRET RADIUS_GATEWAY_SECRET RADIUS_BACKEND_SUBNET RADIUS_GATEWAY_SUBNET
export RADIUS_DB_HOST RADIUS_DB_PORT RADIUS_DB_NAME RADIUS_DB_USER RADIUS_DB_PASSWORD

# If ./radius is mounted at /opt/radius-config, copy into /etc/freeradius with strict 0640 permissions
if [ -d /opt/radius-config ]; then
  cp /opt/radius-config/clients.conf.template /etc/freeradius/clients.conf.template
  cp /opt/radius-config/mods-enabled/sql.template /etc/freeradius/mods-available/sql.template
  cp /opt/radius-config/mods-enabled/pap /etc/freeradius/mods-enabled/pap
  cp /opt/radius-config/sites-enabled/default /etc/freeradius/sites-enabled/default
fi

sed -i 's/\r$//' \
  /etc/freeradius/clients.conf.template \
  /etc/freeradius/mods-available/sql.template \
  /etc/freeradius/mods-enabled/pap \
  /etc/freeradius/sites-enabled/default

chown root:freerad /etc/freeradius/mods-enabled/pap /etc/freeradius/sites-enabled/default
chmod 640 /etc/freeradius/mods-enabled/pap /etc/freeradius/sites-enabled/default

envsubst '$RADIUS_SHARED_SECRET $RADIUS_GATEWAY_SECRET $RADIUS_BACKEND_SUBNET $RADIUS_GATEWAY_SUBNET' < /etc/freeradius/clients.conf.template > /etc/freeradius/clients.conf
chown root:freerad /etc/freeradius/clients.conf
chmod 640 /etc/freeradius/clients.conf

envsubst '$RADIUS_DB_HOST $RADIUS_DB_PORT $RADIUS_DB_USER $RADIUS_DB_PASSWORD $RADIUS_DB_NAME' < /etc/freeradius/mods-available/sql.template > /etc/freeradius/mods-available/sql
chown root:freerad /etc/freeradius/mods-available/sql
chmod 640 /etc/freeradius/mods-available/sql

ln -sf /etc/freeradius/mods-available/sql /etc/freeradius/mods-enabled/sql

exec freeradius -f -l stdout
