js
// server.js
// Simple Express server that fetches a target URL and parses Open Graph tags for video links.

const express = require('express');
const fetch = require('node-fetch');
const cheerio = require('cheerio');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

function extractOgVideo(html){
  const $ = cheerio.load(html);
  // Common OG tags
  const ogVideo = $('meta[property="og:video"]').attr('content')
    || $('meta[property="og:video:secure_url"]').attr('content')
    || $('meta[property="og:video:url"]').attr('content');

  if(ogVideo) return ogVideo;

  // fallback: video tag src
  const videoSrc = $('video').attr('src') || $('video source').attr('src');
  if(videoSrc) return videoSrc;

  // fallback: twitter player card
  const twitterPlayer = $('meta[name="twitter:player:stream"]').attr('content')
    || $('meta[name="twitter:player:stream:content_type"]').attr('content');
  if(twitterPlayer) return twitterPlayer;

  return null;
}

app.post('/api/getVideo', async (req, res) => {
  const { url } = req.body || {};
  if(!url) return res.status(400).send('Missing url');

  // Basic validation
  try{
    const parsed = new URL(url);
  }catch(e){
    return res.status(400).send('Invalid URL');
  }

  try{
    // Some sites block automated requests; set a common browser UA
    const resp = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'} });
    if(!resp.ok) return res.status(502).send('Failed to fetch target page: ' + resp.status);

    const html = await resp.text();
    const video = extractOgVideo(html);
    if(!video) return res.json({ video: null });

    // If returned URL is relative, resolve against original
    const finalUrl = new URL(video, url).href;

    return res.json({ video: finalUrl });
  }catch(err){
    console.error('Error fetching/parsing target:', err);
    return res.status(500).send('Server error');
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log('Server running on port', PORT));

