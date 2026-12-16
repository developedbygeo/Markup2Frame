export interface McpLaunch {
  command: string;
  args: string[];
  appPath: string;
  runsFromSource: boolean;
}

export interface McpSnippet {
  id: string;
  agent: string;
  where: string;
  text: string;
}
