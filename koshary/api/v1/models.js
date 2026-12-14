// The one model the demo endpoint serves, so a settings panel that asks has an answer.
export default function handler(request, response) {
  response.writeHead(200, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
  });
  response.end(JSON.stringify({ object: "list", data: [{ id: "demo-scripted", object: "model", owned_by: "wasla" }] }));
}
