# Reviewing the Argo Ephemeral console

The operator, Go API and frontend are separate processes. The connected UI calls the same-origin /api/v1 endpoints. The API reads and writes namespaced ephemeral.argo.io/v1alpha1 EphemeralApplication resources. The operator reconciles them. An accepted write alone does not establish that Argo CD deployed the revision.

## Local checks

Use a disposable copy without tracked web/node_modules. From the repository root in a POSIX shell:

```sh
review=$(mktemp -d)
git archive HEAD web ':(exclude)web/node_modules' | tar -x -C "$review"
cd "$review/web"
npm ci --legacy-peer-deps
npm run test:api
npm run build
npm run build:demo
npm run demo
```

The archive reflects committed code. The Node tests use loopback HTTP fixtures and a separate in-memory demo adapter. The demo must display Local demo, disable credentials, survive navigation and discard local edits on reload. Confirm there are no /api calls in browser developer tools. Only dist-demo/ belongs on a public demo host.

## Container checks

From the repository root, with Docker running:

```sh
docker build -f Dockerfile.ui -t argo-ui:review .
docker run --rm --add-host argo-ephemeral-api-service:127.0.0.1 argo-ui:review nginx -t
docker run --rm --add-host argo-ephemeral-api-service:127.0.0.1 -p 127.0.0.1:8090:80 argo-ui:review
```

In another terminal, check http://127.0.0.1:8090/healthz and http://127.0.0.1:8090/settings. This local host mapping only allows Nginx to resolve its upstream. No API is provided in this container smoke test. Do not enter credentials here. Stop with Ctrl+C.

Both image recipes copy the UI sources explicitly after npm ci. Their final stage contains dist/. The root Dockerfile.ui is the Makefile target. The current Kubernetes manifest uses localhost/argo-ephemeral-ui:latest with imagePullPolicy Never. Ensure the intended image is loaded on the test nodes or supply an environment-specific image reference and pull policy. A merge alone does not update running pods.

## Read-only cluster check

Have the maintainer select an authorized staging context with the CRD, API, operator and Argo CD installed. Confirm the API service and port before forwarding:

```sh
kubectl config current-context
kubectl -n argo-ephemeral-operator-system get service argo-ephemeral-api-service
kubectl -n argo-ephemeral-operator-system port-forward service/argo-ephemeral-api-service 8080:8080
```

From the clean web copy run npm run dev in a second terminal. Vite forwards /api to localhost:8080. Open the local URL and choose Settings → Test and save with a short-lived test token supplied through the team's normal process. Never paste credentials into an issue, a PR or the demo. This checks GET /api/v1/metrics. Cross-check an existing resource and its namespace against kubectl. The dashboard counts come from the list snapshot, so they update with the rows.

The browser uses sessionStorage. Older localStorage tokens are ignored. Clear token removes both keys. A rejected candidate must not replace a different valid session. Check 401 and 403 handling with fixtures.

## Controlled write check

Only in a disposable, approved namespace, use a known test repository and leave secrets and pruning disabled. Review the following with the maintainer:

1. POST /api/v1/ephemeral-apps/create returns 201 and the requested name and namespace. Avoid the reserved resource name "create".
2. GET /api/v1/ephemeral-apps/{name}?namespace={namespace} returns that resource. Verify the operator reports the actual phase, application name and deployment namespace.
3. PATCH the same URL with only spec.expirationDate. Check the returned timestamp and confirm it persists after refreshing. Compare times at whole-second precision.
4. Delete only the newly created fixture. Expect 204 and verify eventual cleanup independently. Recheck the list and clear the token.

## Authorization boundary

The current API validates bearer credentials with TokenReview and uses its configured Kubernetes client in the handlers. This UI change does not add per-caller authorization. Confirm the intended access policy for each verb and namespace, including list and metrics, before multi-user use. Review whether resource responses can include inline secret values. Keep the connected console private and use HTTPS outside local development. Do not expose a cluster token or the connected build through the public demo.
