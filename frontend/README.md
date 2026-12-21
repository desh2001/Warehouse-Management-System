# Depot warehouse UI

Run `npm ci` and `npm run dev` in frontend with Node 20.19+ and the backend running. Sign in with an existing WMS account. The UI defaults to http://localhost:5000/api/v1. For the Compose backend, put `VITE_API_URL=http://localhost:4000/api/v1` in frontend/.env before starting Vite. Use the public HTTPS API URL before building for deployment. Run `npm run build` to type-check and generate dist.

Warehouse read access is required for the directory. Use Ctrl K for a global lookup or Scan barcode with a keyboard scanner. Notifications list changes made in this tab since sign-in or refresh. Occupancy is fetched on demand for visible rows. Use Refresh to reload data.


## Workspace

- Dashboard counts cover all warehouses. An occupied slot can have unused capacity.
- Set up Warehouses, Zones, then Slots. Select a slot name to inspect contents, set capacity, edit it or change access.
- Register incoming pallets under ERP pallets. The backend needs ERP_API_URL and, when required, ERP_API_KEY. Keep these out of the frontend. The current Compose service does not pass them through.
- In Inventory, use Assign for received units and Relocate for stored units. Assign commits one storage unit per confirmation. Use the storage details dialog to copy its ID for history filters.
- Use Pallet tracking to locate a pallet by code and review movements. Picking accepts a container UUID from tracking or inventory. Prepare dispatch marks a fully picked task pending ERP reconciliation.
- Reports includes occupancy, movements and dispatch. Date filters use the local timezone. Audit log and ERP sync are permission restricted.

The menu follows the route permissions returned by the API. Some seeded groups use older names such as storage.assign where the assignment routes expect assignment.recommend and assignment.confirm. The frontend does not grant missing permissions. User management and ERP configuration are not exposed by the current HTTP API.

## Verification

Run `npm test` for type checking and `npm run smoke` for a production build and a headless browser test with mocked API responses. The test defaults to Edge on Windows. Set CHROME_BIN to a Chromium executable for other installations. No live credentials are needed.

## Docker Compose

Run from the repository root with Docker Desktop running. The default web address is http://localhost:3001. Set FRONTEND_PORT in the root .env to change it. The frontend uses /api/v1 through a reverse proxy to backend:4000 inside Compose. The Docker build excludes local frontend .env files.

- Start the full stack with Nginx: `docker compose up -d --build`
- Start with Vite hot reload: `docker compose -f docker-compose.yml -f compose.dev.yaml up -d --build`
- Return to Nginx: `docker compose up -d --build frontend`
- Check status: `docker compose ps`
- Stop the stack while retaining data: `docker compose stop`

Development mounts src and index.html read-only. Rebuild after dependency or configuration changes. Keep development mode on a trusted local network. The local npm dev workflow remains available separately.
