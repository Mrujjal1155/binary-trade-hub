/**
 * HTML Sanitization utility to prevent XSS attacks
 * 
 * This sanitizer removes dangerous HTML elements and attributes while preserving
 * safe formatting tags commonly used in rich text editors.
 */

// Allowed HTML tags for rich text content
const ALLOWED_TAGS = new Set([
  'p', 'br', 'b', 'strong', 'i', 'em', 'u', 'strike', 's', 'del',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li',
  'blockquote', 'pre', 'code',
  'a', 'span', 'div',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'img', 'hr'
]);

// Allowed attributes for each tag
const ALLOWED_ATTRIBUTES: Record<string, Set<string>> = {
  'a': new Set(['href', 'target', 'rel', 'title']),
  'img': new Set(['src', 'alt', 'width', 'height', 'title']),
  'span': new Set(['class', 'style']),
  'div': new Set(['class', 'style']),
  'p': new Set(['class', 'style']),
  'table': new Set(['class', 'style']),
  'th': new Set(['colspan', 'rowspan', 'class', 'style']),
  'td': new Set(['colspan', 'rowspan', 'class', 'style']),
  '*': new Set(['class']) // Global attributes
};

// Safe CSS properties for style attribute
const SAFE_CSS_PROPERTIES = new Set([
  'color', 'background-color', 'font-size', 'font-weight', 'font-style',
  'text-align', 'text-decoration', 'line-height', 'margin', 'padding',
  'margin-top', 'margin-bottom', 'margin-left', 'margin-right',
  'padding-top', 'padding-bottom', 'padding-left', 'padding-right',
  'border', 'border-radius', 'width', 'max-width', 'height', 'max-height'
]);

// Dangerous URL protocols
const DANGEROUS_PROTOCOLS = ['javascript:', 'vbscript:', 'data:'];

/**
 * Sanitizes a URL to prevent javascript: and other dangerous protocols
 */
function sanitizeUrl(url: string): string {
  const trimmedUrl = url.trim().toLowerCase();
  
  for (const protocol of DANGEROUS_PROTOCOLS) {
    if (trimmedUrl.startsWith(protocol)) {
      return '#';
    }
  }
  
  // Only allow http, https, mailto, tel protocols
  if (trimmedUrl.startsWith('http://') || 
      trimmedUrl.startsWith('https://') || 
      trimmedUrl.startsWith('mailto:') || 
      trimmedUrl.startsWith('tel:') ||
      trimmedUrl.startsWith('/') ||
      trimmedUrl.startsWith('#')) {
    return url;
  }
  
  // If it doesn't match known safe protocols, add https://
  if (!trimmedUrl.includes(':')) {
    return url; // Relative URL, safe
  }
  
  return '#'; // Unknown protocol, block it
}

/**
 * Sanitizes CSS style attribute
 */
function sanitizeStyle(style: string): string {
  const sanitizedParts: string[] = [];
  const parts = style.split(';');
  
  for (const part of parts) {
    const [property, ...valueParts] = part.split(':');
    if (!property || valueParts.length === 0) continue;
    
    const cleanProperty = property.trim().toLowerCase();
    const value = valueParts.join(':').trim();
    
    if (SAFE_CSS_PROPERTIES.has(cleanProperty)) {
      // Check for url() or expression() in value
      const lowerValue = value.toLowerCase();
      if (!lowerValue.includes('url(') && 
          !lowerValue.includes('expression(') &&
          !lowerValue.includes('javascript:')) {
        sanitizedParts.push(`${cleanProperty}: ${value}`);
      }
    }
  }
  
  return sanitizedParts.join('; ');
}

/**
 * Escapes HTML entities to prevent XSS
 */
function escapeHtml(text: string): string {
  const htmlEntities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
  };
  
  return text.replace(/[&<>"']/g, (char) => htmlEntities[char] || char);
}

/**
 * Sanitizes HTML content to prevent XSS attacks
 * 
 * @param html - The HTML string to sanitize
 * @returns Sanitized HTML string safe for rendering
 */
export function sanitizeHtml(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }
  
  // Create a temporary DOM parser
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  // Remove all script tags and event handlers
  const scripts = doc.querySelectorAll('script, style, iframe, frame, object, embed, form, input, button, textarea, select');
  scripts.forEach(el => el.remove());
  
  // Process all elements
  const processNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtml(node.textContent || '');
    }
    
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }
    
    const element = node as Element;
    const tagName = element.tagName.toLowerCase();
    
    // If tag is not allowed, just return the text content
    if (!ALLOWED_TAGS.has(tagName)) {
      return Array.from(element.childNodes).map(processNode).join('');
    }
    
    // Build sanitized attributes
    const allowedAttrs = ALLOWED_ATTRIBUTES[tagName] || new Set();
    const globalAttrs = ALLOWED_ATTRIBUTES['*'] || new Set();
    const attrs: string[] = [];
    
    for (const attr of Array.from(element.attributes)) {
      const attrName = attr.name.toLowerCase();
      
      // Skip event handlers
      if (attrName.startsWith('on')) continue;
      
      // Check if attribute is allowed
      if (!allowedAttrs.has(attrName) && !globalAttrs.has(attrName)) continue;
      
      let value = attr.value;
      
      // Sanitize URLs
      if (attrName === 'href' || attrName === 'src') {
        value = sanitizeUrl(value);
      }
      
      // Sanitize style
      if (attrName === 'style') {
        value = sanitizeStyle(value);
        if (!value) continue;
      }
      
      // Add rel="noopener noreferrer" for external links
      if (attrName === 'href' && value.startsWith('http')) {
        if (!element.getAttribute('rel')?.includes('noopener')) {
          attrs.push('rel="noopener noreferrer"');
        }
        if (!element.getAttribute('target')) {
          attrs.push('target="_blank"');
        }
      }
      
      attrs.push(`${attrName}="${escapeHtml(value)}"`);
    }
    
    // Process children
    const children = Array.from(element.childNodes).map(processNode).join('');
    
    // Self-closing tags
    if (['br', 'hr', 'img'].includes(tagName)) {
      return `<${tagName}${attrs.length ? ' ' + attrs.join(' ') : ''} />`;
    }
    
    return `<${tagName}${attrs.length ? ' ' + attrs.join(' ') : ''}>${children}</${tagName}>`;
  };
  
  return Array.from(doc.body.childNodes).map(processNode).join('');
}

/**
 * Strips all HTML tags and returns plain text
 */
export function stripHtml(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }
  
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  return doc.body.textContent || '';
}

export default sanitizeHtml;
