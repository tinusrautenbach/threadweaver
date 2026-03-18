services:
  worker:
    build:
      context: .
      dockerfile: docker/Dockerfile.worker
    deploy:
      replicas: ${WORKER_COUNT:-5}
    ports:
      - "3000"
    environment:
      - WORKER_ID=${WORKER_ID:-worker}
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
    volumes:
      - ${WORKSPACE_PATH:-.}:/workspace
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    networks:
      - threadweaver

networks:
  threadweaver:
    driver: bridge
