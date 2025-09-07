# MCP Integration Guide

## Overview

The Dual-Persona Career Coach now supports Model Context Protocol (MCP) integration, enabling AI coaches Oliver and Steve to access external knowledge bases for enhanced career coaching insights.

## Features

### 🎯 Enhanced AI Coaching
- **Industry-Specific Insights**: Access current industry trends, skills, and requirements
- **Role Analysis**: Deep understanding of job requirements and career progression paths
- **Company Intelligence**: Company culture, values, and specific hiring preferences
- **Resume Optimization**: Data-driven suggestions based on current market demands

### 🔧 Technical Integration
- **Seamless Integration**: MCP runs alongside existing Gemini AI workflows
- **Backward Compatibility**: App works perfectly without MCP enabled
- **Error Handling**: Graceful fallback when knowledge bases are unavailable
- **Real-time Data**: Access to up-to-date market and industry information

## Configuration

### Environment Variables

Create a `.env` file based on `.env.example`:

```bash
# Enable MCP integration
VITE_MCP_ENABLED=true

# Configure knowledge base servers
VITE_MCP_INDUSTRY_SERVER=/path/to/industry-server
VITE_MCP_ROLE_SERVER=/path/to/role-server  
VITE_MCP_COMPANY_SERVER=/path/to/company-server
```

### Knowledge Base Types

1. **Industry Knowledge Base** (`industry`)
   - Industry trends and market data
   - Skill demand analysis
   - Career path recommendations
   - Salary benchmarks

2. **Role Analysis Base** (`role`)
   - Job description parsing
   - Skill requirement extraction
   - Career progression paths
   - Interview preparation insights

3. **Company Intelligence Base** (`company`)
   - Company culture and values
   - Recent news and developments
   - Hiring patterns and preferences
   - Organizational structure insights

## MCP Server Setup

### Option 1: Local MCP Servers

Install and configure MCP servers on your local machine:

```bash
# Install MCP SDK
npm install -g @modelcontextprotocol/sdk

# Start industry knowledge server
mcp-server --config industry-config.json --port 8080

# Start role analysis server  
mcp-server --config role-config.json --port 8081

# Start company intelligence server
mcp-server --config company-config.json --port 8082
```

### Option 2: Custom MCP Integration

Implement your own MCP servers using the MCP SDK:

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';

const server = new Server(
  {
    name: 'career-knowledge-server',
    version: '1.0.0'
  },
  {
    capabilities: {
      tools: {
        search_knowledge: {
          description: 'Search industry-specific knowledge',
          inputSchema: {
            type: 'object',
            properties: {
              query: { type: 'string' },
              industry: { type: 'string' },
              context: { type: 'string' }
            }
          }
        }
      }
    }
  }
);
```

## Usage

### 1. Enable MCP in Environment
Set `VITE_MCP_ENABLED=true` in your `.env` file.

### 2. Configure Knowledge Base URLs
Add server paths or URLs for each knowledge base type.

### 3. Use Enhanced Input Form
The input form will display additional options when MCP is enabled:

- **Industry Context**: Specify your industry for targeted insights
- **Knowledge Sources**: Select which knowledge bases to query

### 4. Experience Enhanced Coaching
Oliver and Steve will incorporate external knowledge into their analysis:

- **Narrative Generation**: Industry-specific language and keywords
- **Resume Feedback**: Market-driven optimization suggestions  
- **Strategic Analysis**: Current market context and opportunities

## API Integration Points

### Narrative Generation
```typescript
// MCP data is automatically integrated into prompts
const narrative = await generateNarrative({
  projectDescription: "...",
  jobTarget: "...",
  selectedKnowledgeBases: ["industry-insights", "role-analyzer"],
  industryContext: "technology"
});
```

### Resume Feedback
```typescript
// Resume optimization uses MCP insights
const feedback = await generateFeedback(narrative, resume, {
  selectedKnowledgeBases: ["role-analyzer", "company-intel"],
  industryContext: "fintech"
});
```

## Error Handling

The application gracefully handles MCP failures:

```typescript
try {
  const insights = await searchIndustryData(query, industry);
  // Use MCP insights
} catch (error) {
  console.warn('MCP unavailable, using standard coaching');
  // Continue with standard AI coaching
}
```

## Monitoring and Debugging

### Enable Debug Logging
Set environment variable for detailed MCP logs:
```bash
VITE_MCP_DEBUG=true
```

### Check MCP Status
Use the React hook to monitor MCP status:
```typescript
const { isEnabled, isInitialized, error } = useMCP();

if (error) {
  console.error('MCP Error:', error);
}
```

## Performance Considerations

- **Caching**: MCP responses are cached to improve performance
- **Timeouts**: Requests timeout after 10 seconds to prevent blocking
- **Concurrent Queries**: Multiple knowledge bases are queried in parallel
- **Fallback**: Standard coaching continues if MCP fails

## Security

- **Input Validation**: All MCP inputs are sanitized
- **Error Isolation**: MCP failures don't crash the main application
- **Access Control**: Knowledge base access is controlled via configuration
- **Data Privacy**: User data is only sent to configured, trusted MCP servers

## Troubleshooting

### Common Issues

1. **MCP Not Enabled**
   - Check `VITE_MCP_ENABLED=true` in `.env`
   - Verify at least one knowledge base server is configured

2. **Connection Failures**
   - Verify server URLs are accessible
   - Check server logs for errors
   - Ensure proper authentication if required

3. **Slow Performance**
   - Check network latency to MCP servers
   - Consider local caching solutions
   - Optimize knowledge base queries

### Debug Steps

1. Check browser console for MCP-related errors
2. Verify environment variables are loaded correctly
3. Test MCP server connectivity independently
4. Review server logs for request/response details

## Future Enhancements

- **Additional Knowledge Sources**: LinkedIn API, job boards, salary data
- **Real-time Updates**: WebSocket connections for live data
- **Personalization**: User-specific knowledge base preferences
- **Analytics**: Track which insights improve user outcomes