FROM caddy:2-alpine
RUN apk add --no-cache jq openssl
COPY Caddyfile /etc/caddy/Caddyfile
COPY run.sh /usr/local/bin/flowsync-gateway
COPY web/ /srv/flowsync/
RUN chmod 755 /usr/local/bin/flowsync-gateway
ENTRYPOINT ["/usr/local/bin/flowsync-gateway"]
