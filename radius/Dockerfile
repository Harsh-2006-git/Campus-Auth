FROM freeradius/freeradius-server:latest

# Install envsubst (gettext-base) and postgresql-client for healthchecks/debugging.
# Note: rlm_sql_postgresql.so is already pre-installed in /usr/lib/freeradius/.
RUN apt-get update && \
    apt-get install -y --no-install-recommends gettext-base postgresql-client && \
    rm -rf /var/lib/apt/lists/*

# FreeRADIUS 3.2.11 in this image reads from /etc/freeradius (with /etc/raddb -> /etc/freeradius)
COPY clients.conf.template /etc/freeradius/clients.conf.template
COPY mods-enabled/sql.template /etc/freeradius/mods-available/sql.template
COPY mods-enabled/pap /etc/freeradius/mods-enabled/pap
COPY sites-enabled/default /etc/freeradius/sites-enabled/default
COPY entrypoint.sh /usr/local/bin/radius-entrypoint.sh

RUN sed -i 's/\r$//' /usr/local/bin/radius-entrypoint.sh \
    /etc/freeradius/clients.conf.template \
    /etc/freeradius/mods-available/sql.template \
    /etc/freeradius/mods-enabled/pap \
    /etc/freeradius/sites-enabled/default && \
    chmod +x /usr/local/bin/radius-entrypoint.sh && \
    ln -sf /etc/freeradius/mods-available/sql /etc/freeradius/mods-enabled/sql

EXPOSE 1812/udp 1813/udp

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD pgrep -x freeradius >/dev/null || exit 1

ENTRYPOINT ["/usr/local/bin/radius-entrypoint.sh"]
