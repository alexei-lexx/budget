# AI Agent Trace Specification

## Purpose

Provides observability into AI agent execution by capturing and surfacing the full message trace — reasoning, tool calls, and tool results — for each AI-powered operation, so users and developers can understand and debug how the AI arrived at its response.

## Requirements

### Requirement: Agent Trace Capture

The AI agent SHALL capture all messages produced during a response cycle as a chronological sequence of typed trace messages. Each message SHALL be one of four types: TEXT (reasoning or plain-text content from the model), TOOL_CALL (a tool invocation request with name and JSON-formatted inputs), TOOL_RESULT (the output returned by a successful tool execution with the corresponding tool name), or TOOL_ERROR (the error of a failed tool execution with the corresponding tool name). The trace SHALL be returned alongside the primary result of every AI-powered operation.

#### Scenario: Trace includes tool calls and results for each tool used

- **WHEN** the AI agent processes a request and calls one or more tools
- **THEN** the trace contains a TOOL_CALL message for each tool invoked, followed by a TOOL_RESULT message when the call succeeds or a TOOL_ERROR message when the call fails, in the order they occurred

#### Scenario: Trace includes reasoning as TEXT messages

- **WHEN** the model produces internal reasoning content during processing
- **THEN** the reasoning appears in the trace as TEXT messages at the position where the reasoning occurred

#### Scenario: Trace contains only TEXT messages when no tools are called

- **WHEN** the AI agent produces a response without invoking any tools
- **THEN** the trace contains one or more TEXT messages and no TOOL_CALL, TOOL_RESULT, or TOOL_ERROR messages

#### Scenario: Tool call inputs are JSON-formatted

- **WHEN** a TOOL_CALL message is included in the trace
- **THEN** the input field contains the tool arguments as pretty-printed JSON

#### Scenario: Tool result outputs are JSON-formatted when applicable

- **WHEN** a TOOL_RESULT message contains JSON-parseable content
- **THEN** the output field contains the result as pretty-printed JSON

### Requirement: Agent Trace Trigger Button

The system SHALL display a trigger button near the send button on each AI-powered page. The trigger button SHALL always be visible but disabled before any request has been made and while a request is in progress. It SHALL become enabled once any response has been received — whether successful or failed — and remain enabled until the next request begins.

#### Scenario: Trigger button is disabled before the first request

- **WHEN** the user opens an AI-powered page and has not yet submitted a request
- **THEN** the trigger button is visible but disabled

#### Scenario: Trigger button becomes enabled after a successful response

- **WHEN** the AI response completes successfully
- **THEN** the trigger button becomes enabled near the send button

#### Scenario: Trigger button becomes enabled after a failed response

- **WHEN** the AI response completes with a failure
- **THEN** the trigger button becomes enabled near the send button

#### Scenario: Trigger button is disabled while a request is in progress

- **WHEN** the user submits a new request and the AI is processing
- **THEN** the trigger button is visible but disabled

#### Scenario: Trigger button re-enables after subsequent responses

- **WHEN** the user submits a second request and the AI responds
- **THEN** the trigger button is enabled and reflects the latest response trace

### Requirement: Agent Trace Panel

The system SHALL display the agent trace in a modal panel when the trigger button is activated. The panel SHALL list all trace messages in chronological order. Messages SHALL be displayed in an accordion style — one message expanded at a time — allowing the user to inspect each entry individually. Message types SHALL be visually distinguished, and TOOL_ERROR messages SHALL have an error style. JSON content in tool inputs and outputs SHALL be formatted for readability.

#### Scenario: Clicking the trigger button opens the trace panel

- **WHEN** the user clicks the trigger button
- **THEN** a modal panel opens showing all trace messages for the most recent response

#### Scenario: Each message is expandable and collapsible

- **WHEN** the trace panel is open
- **THEN** each message entry can be expanded to show its full content; expanding one message collapses the previously expanded one

#### Scenario: Message types are visually distinguished

- **WHEN** the trace panel displays messages
- **THEN** TEXT, TOOL_CALL, TOOL_RESULT, and TOOL_ERROR messages each have a distinct visual indicator

#### Scenario: Tool errors have an error style

- **WHEN** the trace panel displays a TOOL_ERROR message
- **THEN** the message has an error label and an error color
- **AND** the expanded message shows the tool name and the error message

#### Scenario: Closing the panel returns to the page

- **WHEN** the user closes the trace panel
- **THEN** the modal closes and the underlying page is shown unchanged

### Requirement: Tool Error Messages for the Agent

When a tool call fails, the system SHALL send the agent a message that tells why the call failed, so that the agent can correct the call. For an unexpected error, the system SHALL send a generic message that names the tool, and SHALL NOT send the details of the error.

<!-- TODO: Review the location. This requirement describes the behavior of all agents, not the trace. -->

#### Scenario: Agent receives the validation errors for invalid tool input

- **WHEN** the agent calls a tool with input that does not match the input that the tool expects
- **THEN** the agent receives a message that describes each validation error

#### Scenario: Agent receives the reason of a tool failure

- **WHEN** a tool rejects a request for a known reason, for example a start date after the end date
- **THEN** the agent receives that reason

#### Scenario: Agent receives the message of a safe tool error

- **WHEN** a tool fails with an error that is safe to show to the user
- **THEN** the agent receives the message of that error

#### Scenario: Agent receives a generic message for an unexpected tool error

- **WHEN** a tool fails with an unexpected error
- **THEN** the agent receives a generic message that names the tool
- **AND** the agent does not receive the details of the error
- **AND** the system writes the details of the error to the server log

#### Scenario: Agent receives the reason of an invalid calculation

- **WHEN** the agent asks the calculation tool to calculate an invalid expression
- **THEN** the agent receives the reason why the expression is invalid

### Requirement: Tool Errors in the Trace

The trace SHALL contain one TOOL_ERROR message for each failed tool call, after the related TOOL_CALL message. The TOOL_ERROR message SHALL contain the tool name and the same error text that the agent received.

#### Scenario: Trace shows a tool error for invalid tool input

- **WHEN** the agent calls a tool with input that does not match the input that the tool expects
- **THEN** the trace contains a TOOL_ERROR message with the validation errors after the TOOL_CALL message
- **AND** the trace contains no TOOL_RESULT message for that call

#### Scenario: Trace shows a tool error for a tool failure

- **WHEN** a tool rejects a request for a known reason
- **THEN** the trace contains a TOOL_ERROR message with that reason instead of a TOOL_RESULT message

#### Scenario: Trace shows a tool error for an unexpected error

- **WHEN** a tool fails with an unexpected error
- **THEN** the trace contains a TOOL_ERROR message with the same generic message that the agent received
- **AND** the trace does not contain the details of the error

#### Scenario: Trace shows the tool errors of a subagent

- **WHEN** the agent calls a subagent and a tool call of the subagent fails
- **THEN** the trace contains a TOOL_ERROR message for that tool call
