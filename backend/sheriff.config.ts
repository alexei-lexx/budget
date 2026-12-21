import { SheriffConfig, sameTag } from "@sheriff-arch/sheriff-core";

export const config: SheriffConfig = {
  enableBarrelLess: true,
  modules: {
    src: {
      dev: "type:entry-point",
      lambdas: "type:entry-point",
      scripts: "type:entry-point",

      dependencies: "type:composition",

      "graphql/resolvers": "type:inbound-adapter",
      "job-router": "type:inbound-adapter",
      auth: "type:inbound-adapter",
      graphql: "type:inbound-adapter",
      mcp: "type:inbound-adapter",
      webhooks: "type:inbound-adapter",

      providers: "type:outbound-adapter",
      repositories: "type:outbound-adapter",

      langchain: "type:agent-adapter",
      "agent-dtos": "type:presenter",

      "ports/agents": "type:agent-port",
      "ports/crosscut": "type:crosscut-port",
      "ports/jobs": "type:job-port",
      "ports/providers": "type:outbound-port",
      "ports/repositories": "type:outbound-port",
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
    // TODO: sameTag lets adapters import other adapters,
    // for example, mcp can import graphql.
    "type:*": [sameTag, "type:shared"],

    "type:entry-point": ["type:composition", "type:tool"],

    "type:composition": [
      "type:agent-adapter",
      "type:agent-port",
      "type:crosscut-port",
      "type:inbound-adapter",
      "type:inbound-port",
      "type:outbound-adapter",
      "type:outbound-port",
      "type:service",
    ],

    "type:inbound-adapter": [
      // TODO: GraphQL resolvers import AgentTraceMessageType
      // from the agent port.
      "type:agent-port",
      "type:crosscut-port",
      "type:domain",
      "type:inbound-port",
      "type:job-port",
      "type:presenter",
    ],

    "type:outbound-adapter": [
      "type:crosscut-port",
      "type:domain",
      "type:job-port",
      "type:outbound-port",
    ],

    // LangChain is an inbound adapter and an outbound adapter:
    // - The agents implement the agent port (outbound).
    // - The agent tools call services through the service ports (inbound).
    "type:agent-adapter": [
      "type:agent-port",
      "type:crosscut-port",
      "type:domain",
      "type:inbound-port",
      "type:presenter",
    ],

    "type:presenter": ["type:domain"],

    "type:service": [
      "type:agent-port",
      "type:crosscut-port",
      "type:domain",
      "type:inbound-port",
      "type:outbound-port",
    ],

    "type:inbound-port": [
      // TODO: Service ports import AgentMessage and AgentTraceMessage
      // from the agent port.
      "type:agent-port",
      "type:domain",
      // TODO: The transaction service port imports
      // TransactionConnection and TransactionFilterInput
      // from the repository port.
      "type:outbound-port",
    ],

    "type:outbound-port": ["type:domain", "type:job-port"],
  },
};
