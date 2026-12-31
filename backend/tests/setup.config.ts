// Test setup file
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_for_testing_only';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.GEMINI_API_KEY = 'test_gemini_key';
process.env.GEMINI_MODEL = 'gemini-3.5-flash-lite';
