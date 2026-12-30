# Ways to extend Pertexo

When no step does what you need, pick the smallest thing that does. Most needs
are met without writing an integration.

## Pick a way

| You want to | Use | Who can do it |
| --- | --- | --- |
| Call one API from one workflow | [HTTP request](http-requests.md) with a saved [connection](connections.md) | Anyone who can edit the workflow |
| Work something out in JavaScript or Python | [Code](code.md) | Anyone who can edit the workflow |
| Reuse a group of steps | [Call another workflow](call-workflow.md) | Anyone who can edit the workflow |
| Use tools from an MCP server, or offer workflows as tools | [MCP](mcp.md) | See the guide |
| Start a run from your own system | [Webhooks](webhooks.md) or the [API and CLI](automation.md) | See the guides |
| Give everyone named steps for a service, without code | [An integration file](community-integration-authoring.md) | You write it, the server's operator approves it |
| Add a step that needs real code | [A built-in integration](built-in-integrations.md) | Anyone who changes Pertexo's source |

## File or code?

Start with the file. It is one JSON document that says which requests to make
and which values to keep. It can't run code, so an operator can read all of it
before approving it, and it works on a server without rebuilding Pertexo.

Write a built-in integration when a file can't describe the service:

- the sign-in is something other than a bearer token, one header or Basic
- the body is nested, or isn't JSON
- one step needs several requests, such as paging through results
- the service reports errors inside a successful response
- the step isn't HTTP, or starts a run by watching for new data

A built-in integration runs with the server's own rights. It becomes part of
Pertexo's source, so it is reviewed and released with it. Pertexo doesn't load
code plugins from npm or from a folder.

## Next

- [Build an integration from a file](community-integration-authoring.md)
- [Look up a field in the integration file](integration-file.md)
- [Add an integration in code](built-in-integrations.md)
