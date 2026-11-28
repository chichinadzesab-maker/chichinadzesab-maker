# AI Product Search

A small Express API for uploading a CSV catalog and querying product records with OpenAI and Pinecone. The project demonstrates file ingestion, API integration, and a vector-search workflow.

## Requirements

- Node.js 18 or newer
- OpenAI API key
- Pinecone API key and index

## Run locally

```bash
npm install
Copy-Item .env.example .env
npm start
```

Set `OPENAI_API_KEY`, `PINECONE_API_KEY`, and `PINECONE_INDEX_NAME` in `.env`. Keep real keys out of source control. The included `products.csv` is a small demo catalog; uploaded files are runtime data and are ignored.

## Notes

This is a prototype API, not a production deployment. Review file size limits, validation, access control, and error handling before exposing it publicly.

