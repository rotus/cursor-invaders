# Use Chainguard's minimal static file server
FROM cgr.dev/chainguard/static:latest

# Copy game files to the web root
# Chainguard static serves from /usr/share/nginx/html by default
COPY --chown=65532:65532 index.html /usr/share/nginx/html/
COPY --chown=65532:65532 styles.css /usr/share/nginx/html/
COPY --chown=65532:65532 audio.js input.js game.js /usr/share/nginx/html/
COPY --chown=65532:65532 README.md /usr/share/nginx/html/

# The image runs on port 8080 by default
EXPOSE 8080

# Container runs as non-root user (65532) by default
# No need for CMD - the base image handles serving static files