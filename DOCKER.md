# Running TaskFlow with Docker

Docker Compose runs the frontend, backend, MongoDB, and Redis. MongoDB data is
stored in the `mongo_data` named volume. MongoDB and Redis are only reachable
inside the Compose network; the frontend is the only published service.

1. Copy `.env.docker.example` to `.env`.
2. Replace the MongoDB password, Redis password, and JWT secret with unique
   random alphanumeric values. Keep passwords alphanumeric because they are
   embedded in connection URLs.
3. Start the containers from the repository root:

   ```powershell
   docker compose up --build -d
   ```

4. Open `http://localhost:8080`. To use another host port, change `APP_PORT`
   in `.env`.

View container status and logs:

```powershell
docker compose ps
docker compose logs -f
```

Stop the containers while retaining database data:

```powershell
docker compose down
```

For EC2, set `APP_PORT=80` and allow inbound TCP port 80 in the instance's
security group. Add HTTPS through a reverse proxy or load balancer before
handling real user traffic. Configure `EMAIL_USER` and `EMAIL_PASS` if reminder
emails are needed.
