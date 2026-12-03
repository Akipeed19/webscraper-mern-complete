import dns from 'node:dns/promises';
import net from 'node:net';
import * as cheerio from 'cheerio';

function isPrivateIPv4(ip) {
  const p = ip.split('.').map(Number);
  return p.length === 4 && (
    p[0] === 10 || p[0] === 127 || p[0] === 0 ||
    (p[0] === 169 && p[1] === 254) ||
    (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
    (p[0] === 192 && p[1] === 168) || p[0] >= 224
  );
}

export async function validatePublicUrl(rawUrl) {
  let parsed;
  try { parsed = new URL(rawUrl); } catch { throw new Error('Enter a valid website URL.'); }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Only HTTP and HTTPS websites are supported.');
  if (parsed.username || parsed.password) throw new Error('URLs containing login credentials are not allowed.');
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) {
    throw new Error('Local or private network addresses cannot be scraped.');
  }
  if (net.isIP(host) === 4 && isPrivateIPv4(host)) throw new Error('Private network addresses cannot be scraped.');
  if (net.isIP(host) === 6 && (host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80'))) {
    throw new Error('Private network addresses cannot be scraped.');
  }
  if (!net.isIP(host)) {
    const records = await dns.lookup(host, { all: true });
    if (!records.length || records.some(r => net.isIP(r.address) === 4 && isPrivateIPv4(r.address))) {
      throw new Error('The website does not resolve to a public address.');
    }
  }
  return parsed;
}

export async function scrapeWebsite(rawUrl) {
  const parsed = await validatePublicUrl(rawUrl);
  let response;
  try {
    response = await fetch(parsed.href, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; MiniProjectWebScraper/1.0)',
        Accept: 'text/html,application/xhtml+xml'
      },
      signal: AbortSignal.timeout(12000),
      redirect: 'follow'
    });
  } catch (error) {
    if (error.name === 'AbortError' || error.name === 'TimeoutError') throw error;
    const networkError = new Error(
      'Could not fetch this page. It may require sign-in or block automated requests. Try a public webpage that does not require an account.'
    );
    networkError.code = 'SCRAPE_NETWORK_ERROR';
    networkError.cause = error;
    throw networkError;
  }
  if (!response.ok) throw new Error(`Website responded with status ${response.status}.`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) throw new Error('This URL did not return an HTML webpage.');
  const html = await response.text();
  const $ = cheerio.load(html);
  $('script, style, noscript, iframe, svg').remove();

  const title = $('title').first().text().trim() || $('h1').first().text().trim() || 'Untitled page';
  const description = $('meta[name="description"]').attr('content') ||
    $('meta[property="og:description"]').attr('content') || '';
  const headings = $('h1, h2, h3').map((_, el) => $(el).text().replace(/\s+/g, ' ').trim())
    .get().filter(Boolean).slice(0, 30);
  const links = $('a[href]').map((_, el) => {
    const href = $(el).attr('href');
    try {
      const absolute = new URL(href, parsed.href);
      if (!['http:', 'https:'].includes(absolute.protocol)) return null;
      return { text: $(el).text().replace(/\s+/g, ' ').trim().slice(0, 160) || absolute.hostname, url: absolute.href };
    } catch { return null; }
  }).get().filter(Boolean).slice(0, 50);
  const textPreview = $('body').text().replace(/\s+/g, ' ').trim().slice(0, 5000);

  return {
    url: parsed.href, domain: parsed.hostname, title: title.slice(0, 300),
    description: description.slice(0, 1000), headings, links, textPreview
  };
}
