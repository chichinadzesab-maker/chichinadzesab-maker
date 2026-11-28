require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const { OpenAI } = require('openai');
const { Pinecone } = require('@pinecone-database/pinecone');

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });

app.get('/', (req, res) => {
  res.json({ message: 'AI Search Engine is running!' });
});

app.post('/upload', upload.single('file'), async (req, res) => {
  const products = [];

  fs.createReadStream(req.file.path, { encoding: 'utf8' })
    .pipe(csv({
      mapHeaders: ({ header }) => header.trim().replace(/^\uFEFF/, '')
    }))
    .on('data', (row) => {
      const product = {};
      for (const key of Object.keys(row)) {
        product[key.trim()] = String(row[key] || '').trim();
      }
      console.log('Read product:', product);
      products.push(product);
    })
    .on('end', async () => {
      console.log(`Total products read: ${products.length}`);
      try {
        const index = pinecone.index(process.env.PINECONE_INDEX_NAME);
        let successCount = 0;

        for (const product of products) {
          const name = product.name || '';
          const description = product.description || '';

          if (!name && !description) {
            console.log('Skipping empty product:', product);
            continue;
          }

          const text = `${name} ${description}`.trim();
          console.log('Indexing:', text.substring(0, 50));

          const embeddingResponse = await openai.embeddings.create({
            model: 'text-embedding-3-small',
            input: text,
          });

          const vector = embeddingResponse.data[0].embedding;

          await index.upsert([{
            id: product.id || String(Date.now() + Math.random()),
            values: vector,
            metadata: {
              name: product.name || '',
              description: product.description || '',
              price: product.price || '',
              image: product.image || '',
              url: product.url || '',
            },
          }]);

          successCount++;
        }

        fs.unlinkSync(req.file.path);
        res.json({ message: `Successfully indexed ${successCount} products.` });
      } catch (err) {
        console.error('Upload error:', err.message);
        res.status(500).json({ error: 'Failed to index products.', detail: err.message });
      }
    });
});

app.post('/search', async (req, res) => {
  const { query } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'Query is required.' });
  }

  try {
    const embeddingResponse = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: query,
    });

    const vector = embeddingResponse.data[0].embedding;
    const index = pinecone.index(process.env.PINECONE_INDEX_NAME);

    const results = await index.query({
      vector,
      topK: 8,
      includeMetadata: true,
    });

    const products = results.matches.map((match) => ({
      id: match.id,
      score: match.score,
      name: match.metadata.name,
      description: match.metadata.description,
      price: match.metadata.price,
      image: match.metadata.image,
      url: match.metadata.url,
    }));

    res.json({ products });
  } catch (err) {
    console.error('Search error:', err.message);
    res.status(500).json({ error: 'Search failed.', detail: err.message });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});`n
