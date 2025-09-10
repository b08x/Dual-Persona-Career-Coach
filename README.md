# Dual-Persona Career Coach 🎭

An AI-powered career coaching application featuring Oliver (empowering strategist) and Steve (cynical realist) - dual AI personas that help transform your raw project experiences into compelling, corporate-ready career narratives.

## ✨ Features

### 🎯 Core Functionality
- **Dual AI Personas**: Oliver provides empowering strategic advice while Steve offers grounded, realistic perspectives
- **Multi-Step Workflow**: INPUT → NARRATIVE → FEEDBACK → DRAFT
- **Resume Enhancement**: Transform honest project descriptions into professional resume content
- **Interactive Feedback**: Select specific advice points to incorporate into your resume
- **Git Integration**: Automatically fetch commit history to enhance project descriptions

### 🚀 New: MCP Integration
- **Knowledge Base Integration**: Connect to external industry databases and career resources
- **Industry-Specific Insights**: Get current market trends, skills demand, and salary benchmarks
- **Company Intelligence**: Access company culture, values, and hiring preferences
- **Role Analysis**: Deep understanding of job requirements and career progression paths
- **Real-time Optimization**: Data-driven resume suggestions based on current market demands

### 🆕 GitHub Account Intelligence
- **Complete Portfolio Analysis**: Analyze entire GitHub accounts, not just single repositories
- **Skill Evolution Tracking**: Track technology adoption and skill development over time
- **Contribution Pattern Analysis**: Evaluate coding consistency and activity levels
- **Project Portfolio Insights**: Assess project diversity, collaboration levels, and technical breadth
- **Career-Aligned Recommendations**: Match GitHub activity with target role requirements

## 🛠️ Technical Stack

- **Frontend**: React 19 + TypeScript
- **Build Tool**: Vite 6.x
- **AI Service**: Google Gemini 2.5 Flash
- **External Knowledge**: Model Context Protocol (MCP) integration
- **Styling**: Tailwind CSS (utility classes)

## 📋 Prerequisites

- Node.js 18+ and npm
- Google Gemini API key ([get one here](https://ai.google.dev/))
- Optional: MCP knowledge base servers for enhanced insights

## 🚀 Quick Start

### 1. Clone and Install
```bash
git clone <repository-url>
cd dual-persona-career-coach
npm install
```

### 2. Environment Setup
Create a `.env` file:
```bash
# Required: Google Gemini API
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Enable MCP for enhanced knowledge integration
VITE_MCP_ENABLED=false
# VITE_MCP_INDUSTRY_SERVER=/path/to/industry-server
# VITE_MCP_ROLE_SERVER=/path/to/role-server
# VITE_MCP_COMPANY_SERVER=/path/to/company-server

# Optional: GitHub MCP Integration for Account-Wide Analysis
# GITHUB_MCP_TOKEN=your_github_personal_access_token_here
```

### 3. Run the Application
```bash
# Development
npm run dev

# Production build
npm run build
npm run preview
```

## 🎭 How It Works

### Standard Workflow
1. **Input Phase**: Describe your project honestly, paste the target job description, and optionally upload your current resume
2. **Narrative Generation**: Oliver and Steve analyze your input and create a corporate-ready narrative with strategic insights
3. **Feedback Phase**: Review specific, actionable feedback for improving your resume
4. **Draft Phase**: Generate an updated resume incorporating your selected feedback points

### Enhanced MCP Workflow
When MCP is enabled, the AI coaches gain access to:
- **Current Industry Data**: Latest trends, skill requirements, and market insights
- **Company-Specific Information**: Culture, values, recent news, and hiring patterns  
- **Role Analysis**: Deep understanding of job requirements and career paths
- **Market-Driven Optimization**: Resume suggestions based on real-time data

### GitHub Account Intelligence Workflow
When GitHub analysis is enabled:
1. **Account Overview**: Analyze profile, repository count, languages used, and contribution patterns
2. **Skill Assessment**: Map coding languages to job requirements and market demand
3. **Portfolio Evaluation**: Identify standout projects and collaboration indicators
4. **Career Alignment**: Compare GitHub activity with target role expectations
5. **Strategic Recommendations**: Suggest portfolio improvements and skill focus areas

## 🔧 MCP Integration

### Overview
Model Context Protocol (MCP) enables the AI coaches to access external knowledge bases, providing more accurate and current career advice.

### Setup MCP Knowledge Bases

1. **Enable MCP**:
   ```bash
   VITE_MCP_ENABLED=true
   ```

2. **Configure Knowledge Sources**:
   ```bash
   # Industry insights (trends, skills, salaries)
   VITE_MCP_INDUSTRY_SERVER=/path/to/industry-server
   
   # Role analysis (job requirements, career paths)
   VITE_MCP_ROLE_SERVER=/path/to/role-server
   
   # Company intelligence (culture, hiring patterns)
   VITE_MCP_COMPANY_SERVER=/path/to/company-server
   ```

3. **Available Knowledge Types**:
   - **Industry**: Market trends, skill demand, salary benchmarks
   - **Role**: Job analysis, requirement extraction, career progression
   - **Company**: Culture insights, recent news, hiring preferences
   - **GitHub**: Account-wide portfolio analysis, skill evolution, project insights

### GitHub MCP Setup

1. **Create GitHub Personal Access Token**:
   - Go to [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
   - Generate a new token with `user` and `public_repo` scopes
   - Copy the token for configuration

2. **Configure Environment Variable**:
   ```bash
   GITHUB_MCP_TOKEN=your_github_personal_access_token_here
   ```

3. **Usage**:
   - Enter any GitHub username in the application
   - Click "Analyze Account" to fetch basic profile info
   - Enable GitHub account analysis for comprehensive insights during coaching
   - Full analysis includes: repositories, languages, contribution patterns, project insights

### Browser Compatibility
The application works perfectly without MCP - it provides graceful fallback to standard AI coaching when knowledge bases are unavailable or in browser environments.

## 🏗️ Project Structure

```
dual-persona-career-coach/
├── components/           # React components
│   ├── InputForm.tsx    # Enhanced with MCP integration
│   ├── NarrativeDisplay.tsx
│   ├── FeedbackSelector.tsx
│   └── ...
├── services/            # Business logic
│   ├── geminiService.ts # Enhanced with MCP knowledge integration
│   └── mcpService.ts    # NEW: MCP knowledge base service
├── hooks/               # Custom React hooks
│   └── useMCP.ts        # NEW: MCP state management
├── types.ts             # Enhanced with MCP interfaces
├── docs/                # Documentation
│   └── MCP_INTEGRATION.md
└── ...
```

## 🎨 UI Enhancements

### New MCP Features
- **Industry Context Input**: Specify your industry for targeted insights
- **Knowledge Base Selection**: Choose which external sources to query
- **Connection Status**: Real-time MCP connection monitoring
- **Fallback Indicators**: Clear indication when operating without external knowledge

### Existing Features  
- **Dark/Light Mode**: Automatic theme switching based on system preferences
- **File Upload**: Support for .txt and .md resume files
- **Git Integration**: Automatic commit history fetching from GitHub repositories
- **Responsive Design**: Optimized for desktop and mobile devices

## 🔍 Example Usage

### Input Example
```
Project Description: "Built a React dashboard that nobody used because the API was slow and the design was confusing. Spent weeks debugging CORS issues."

Job Target: "Senior Frontend Developer at Tech Startup - React, TypeScript, API Integration experience required."

Industry Context: "technology"

GitHub Username: "johndeveloper" (optional, enables account-wide analysis)
```

### AI-Enhanced Output
**Oliver**: "You demonstrated advanced technical problem-solving by architecting a React-based analytics dashboard with API integration, showcasing your expertise in modern frontend development and your persistence in resolving complex CORS configuration challenges."

**Steve**: "Look, you built something that didn't work great initially - welcome to software development. But here's the thing: you identified performance bottlenecks, debugged integration issues, and gained hands-on experience with the exact stack they want. That's exactly what they're looking for."

**With MCP Enhancement**: 
- Industry data shows React developers with API integration experience command 15% higher salaries
- Company values resilience and problem-solving over perfect initial execution
- Current market trend emphasizes full-stack API integration skills

**With GitHub Account Analysis**:
- Account shows 3+ years of consistent JavaScript/React development (47 repositories)
- Strong collaboration indicator: multiple forked projects and contributors
- Recent TypeScript adoption aligns with current job requirements
- Portfolio demonstrates API integration experience across 8 different projects
- Recommendation: Highlight your most starred project as a portfolio centerpiece

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable  
5. Submit a pull request

## 📈 Future Roadmap

- [ ] LinkedIn API integration for profile optimization
- [ ] Real-time salary benchmarking
- [ ] Interview preparation with company-specific insights
- [ ] Portfolio project recommendations based on market trends
- [ ] Career progression path mapping
- [ ] Integration with job boards for direct application insights

## 🐛 Troubleshooting

### Common Issues
1. **MCP Connection Failures**: Check server URLs and ensure services are running
2. **Build Errors**: MCP is disabled in browser environments by design
3. **API Rate Limits**: Gemini API has usage limits; check your quota

### Debug Mode
Enable detailed logging:
```bash
VITE_MCP_DEBUG=true
```

## 📜 License

MIT License - feel free to use this project for your career advancement!

## 🙏 Acknowledgments

- Google Gemini for powerful AI capabilities
- Model Context Protocol for knowledge base integration
- The React and Vite communities for excellent developer tools