import { SheriffConfig, sameTag } from "@sheriff-arch/sheriff-core";

export const config: SheriffConfig = {
  enableBarrelLess: true,
  modules: {
    src: {
      dev: "type:entry-point",
      lambdas: "type:entry-point",
      scripts: "type:entry-point",

      dependencies: "type:composition",

      "graphql/resolvers": "type:inbound-adapter:graphql",
      "job-router": "type:inbound-adapter:job",
      "langchain/tools": "type:inbound-adapter:agent",
      auth: "type:inbound-adapter:auth",
      graphql: "type:inbound-adapter:graphql",
      mcp: "type:inbound-adapter:mcp",
      webhooks: "type:inbound-adapter:web",

      "langchain/agents": "type:outbound-adapter:agent",
      providers: "type:outbound-adapter:provider",
      repositories: "type:outbound-adapter:repository",

      "agent-dtos": "type:presenter",

      "ports/agents": "type:outbound-port:agent",
      "ports/crosscut": "type:crosscut-port",
      "ports/jobs": "type:job-port",
      "ports/providers": "type:outbound-port:provider",
      "ports/repositories": "type:outbound-port:repository",
      "ports/services": "type:inbound-port",
      services: "type:service",

      models: "type:domain",

      types: "type:shared",
      // TODO: Utils contains infrastructure code,
      // such as the DynamoDB client and the DynamoDB helpers.
      // The shared tag lets the domain and services import it.
      utils: "type:shared",

      "migration-runner": "type:tool",
      migrations: "type:tool",
    },
  },
  depRules: {
    // A module can import modules with the same tag and shared modules.
    "type:*": [sameTag, "type:shared"],

    "type:entry-point": ["type:composition", "type:tool"],

    "type:composition": [
      "type:crosscut-port",
      "type:inbound-adapter:*",
      "type:inbound-port",
      "type:outbound-adapter:*",
      "type:outbound-port:*",
      "type:service",
    ],

    "type:inbound-adapter:*": [
      "type:crosscut-port",
      "type:domain",
      "type:inbound-adapter:auth",
      "type:inbound-port",
      "type:job-port",
      "type:presenter",
    ],

    "type:outbound-adapter:*": [
      "type:crosscut-port",
      "type:domain",
      "type:job-port",
      // Each adapter imports only its own port.
      ({ from, to }) =>
        to === from.replace("outbound-adapter", "outbound-port"),
    ],

    "type:outbound-adapter:agent": [
      "type:inbound-adapter:agent", // Agents create their tools.
      "type:inbound-port", // Agents pass services to the tools.
    ],

    "type:presenter": ["type:domain"],

    "type:service": [
      "type:crosscut-port",
      "type:domain",
      "type:inbound-port",
      "type:outbound-port:*",
    ],

    "type:inbound-port": ["type:domain"],

    "type:outbound-port:*": ["type:domain", "type:job-port"],
  },
};
