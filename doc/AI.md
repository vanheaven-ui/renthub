# RentHub AI Integration Plan

**Status:** Planning Phase - No code changes yet

---

## Current State

- Model: `gemini-2.5-flash` (deprecated)
- Library: `@google/genai` v1.22.0
- Features:
  - Ask expert endpoint with optional listing context
  - Generate listing description from basic details
- Issues:
  - Hardcoded model ID
  - No rate limiting beyond express-rate-limit
  - No cost tracking
  - No timeout configuration
  - No structured output validation
  - No tool calling
  - Uses deprecated `temperature` parameter

---

## Migration Plan

### 1. Model Migration

**Target Model:** `gemini-3.8-flash` (most intelligent Flash model)

**Rationale:**
- Free tier available with rate limits
- $0.75 input / $3.75 output per 1M tokens (through 2026-12-31)
- Most intelligent Flash model for complex workflows
- Better for tool calling and structured output

**Deprecated Parameters to Remove:**
- `temperature` - deprecated in Gemini 3.x, model manages its own sampling
- `top_p` - deprecated
- `top_k` - deprecated

**New Environment Variable:**
```
GEMINI_MODEL=gemini-3.8-flash
```

**Migration Steps:**
1. Add `GEMINI_MODEL` to `.env.example`
2. Update `aiController.ts` to use `process.env.GEMINI_MODEL`
3. Remove `temperature` from config
4. Test with new model
5. Update documentation

---

## Feature 1: Search Assistant with Tool Calling

### Description
AI-powered search assistant that uses tool calling to query approved listings from the database, with streaming responses.

### Architecture

```
User Query → LLM → Tool Call → Database → LLM → Streaming Response
```

### Tools

**Tool: SearchListings**
```typescript
{
  name: "search_listings",
  description: "Search for approved rental listings in the database",
  parameters: {
    type: "object",
    properties: {
      location: { type: "string", description: "City or area in Uganda" },
      category: { type: "string", description: "Property type (Apartment, House, etc.)" },
      minPrice: { type: "number", description: "Minimum price per day in UGX" },
      maxPrice: { type: "number", description: "Maximum price per day in UGX" },
      search: { type: "string", description: "Free text search in title/description" }
    },
    required: []
  }
}
```

### Server-Side Validation

**Input Validation:**
- Validate tool call parameters against schema
- Sanitize user query (length limits, prohibited patterns)
- Rate limit per user (30 requests/hour, same as current)

**Output Validation:**
- Stream response chunks
- Limit response length (max 2000 tokens)
- Filter for harmful content

### No Write Actions
- Tool is read-only (SELECT queries only)
- No mutation endpoints exposed to AI
- Database access through Prisma with read-only role

### Acceptance Criteria
- [ ] `GEMINI_MODEL` environment variable configured
- [ ] Tool calling implemented with search_listings tool
- [ ] Server-side parameter validation before tool execution
- [ ] Streaming response implemented
- [ ] Rate limit enforced (30 req/hour per IP)
- [ ] Response length limited (max 2000 tokens)
- [ ] No write database operations from AI
- [ ] Timeout configured (30 seconds)
- [ ] Error handling for tool failures
- [ ] Tests mock Gemini API and database

---

## Feature 2: Listing Writer from Photos

### Description
Generate listing descriptions from uploaded photos with schema-validated output that the owner reviews before saving.

### Architecture

```
Photos Upload → Vision Model → LLM → Schema Validation → Owner Review → Save
```

### Process

1. **Upload Photos:** Owner uploads 1-5 photos
2. **Vision Analysis:** Use Gemini Vision to analyze photos
3. **Generate Description:** LLM generates structured listing data
4. **Schema Validation:** Validate against Listing schema
5. **Owner Review:** Display generated content for review/edit
6. **Save:** Owner saves to database (manual approval)

### Schema Validation

**Output Schema:**
```typescript
{
  title: string (max 100 chars),
  description: string (max 2000 chars),
  location: string,
  category: "Apartment" | "House" | "Villa" | "Guesthouse" | "Cabin" | "Mansion" | "Studio" | "Hostel" | "Cottage" | "Penthouse",
  pricePerDay: number (min 0, max 10000000),
  amenities: string[],
  highlights: string[] (max 5)
}
```

### Acceptance Criteria
- [ ] Photo upload endpoint accepts 1-5 images
- [ ] Gemini Vision model analyzes photos
- [ ] LLM generates structured listing data
- [ ] Schema validation enforces constraints
- [ ] Owner review step required before save
- [ ] Generated content editable by owner
- [ ] Vision model rate limited (10 req/hour per user)
- [ ] Timeout configured (60 seconds for vision)
- [ ] Error handling for vision failures
- [ ] Tests mock Gemini Vision

---

## Feature 3: Evals, Rate Limits, and Cost Controls

### Evals

**Test Cases:**
1. Search assistant returns relevant listings for location queries
2. Search assistant handles empty results gracefully
3. Listing writer generates valid schema output
4. Listing writer handles invalid photo inputs
5. Rate limits enforced per user
6. Cost tracking accurate
7. Timeouts work correctly
8. Error states handled gracefully

**Evaluation Method:**
- Unit tests with mocked AI responses
- Integration tests with test database
- Manual evaluation of AI quality on sample inputs

### Rate Limits

**Current:** 30 requests/hour per IP (express-rate-limit)

**Proposed:**
- Search assistant: 30 req/hour per IP
- Listing writer: 10 req/hour per authenticated user
- Ask expert: 30 req/hour per IP

**Implementation:**
- Use express-rate-limit with user-specific keys
- Store limits in Redis or in-memory (for MVP)
- Expose rate limit status in response headers

### Cost Limits

**Gemini 3.8 Flash Pricing (Free Tier):**
- Free within rate limits
- Paid: $0.75 input / $3.75 output per 1M tokens

**Cost Tracking:**
- Log token usage per request
- Daily cost aggregation
- Alert at 80% of monthly budget
- Hard stop at monthly cap

**Environment Variables:**
```
GEMINI_MAX_TOKENS_PER_DAY=100000
GEMINI_MONTHLY_COST_CAP_USD=50
```

### Timeouts

**Configurable Timeouts:**
- Search assistant: 30 seconds
- Listing writer: 60 seconds (vision takes longer)
- Ask expert: 30 seconds

**Implementation:**
```typescript
const response = await ai.models.generateContent({
  ...config,
  timeout: 30000, // 30 seconds
});
```

### Failure States

**Gemini API Failures:**
- Network errors: Retry with exponential backoff (max 3 retries)
- Rate limit exceeded: Return 429 with retry-after header
- Invalid response: Return 500 with error message
- Content policy violation: Return 400 with policy explanation

**Database Failures:**
- Tool execution fails: Return AI response without tool results
- Schema validation fails: Return validation errors to user

**Timeout Failures:**
- Request timeout: Return partial response if available, else error
- Retry only for idempotent operations

---

## PR Split Strategy

### PR 1: Model Migration
- Add `GEMINI_MODEL` environment variable
- Update model ID to `gemini-3.8-flash`
- Remove deprecated `temperature` parameter
- Update documentation
- Tests: Mock responses with new model ID

### PR 2: Search Assistant Tool Calling
- Implement tool calling infrastructure
- Add search_listings tool
- Add streaming responses
- Add server-side validation
- Tests: Mock tool execution

### PR 3: Listing Writer from Photos
- Add photo upload endpoint
- Integrate Gemini Vision
- Add schema validation
- Add owner review step
- Tests: Mock vision responses

### PR 4: Evals and Cost Controls
- Add eval tests
- Implement enhanced rate limiting
- Add cost tracking
- Add timeouts
- Add failure state handling
- Tests: Verify all controls work

---

## Dependencies

**No new dependencies required** - `@google/genai` supports tool calling and streaming.

**Library Updates:**
- Ensure `@google/genai` is latest version (currently 1.22.0)
- Check for breaking changes in newer versions

---

## Out of Scope

- Redis for rate limiting (use in-memory for MVP)
- Advanced RAG with vector database
- Multi-modal chat beyond listing descriptions
- Voice input/output
- Real-time collaboration on AI-generated content
