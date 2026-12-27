function initBlogFilters(){
 const buttons=[...document.querySelectorAll('.filter-btn')], cards=[...document.querySelectorAll('.blog-card')];
 for(const button of buttons){button.setAttribute('aria-pressed',String(button.classList.contains('active')));button.addEventListener('click',()=>{
  const filter=button.dataset.filter;for(const b of buttons){b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button))}
  for(const c of cards)c.hidden=filter!=='all'&&c.dataset.category!==filter;
 })}
}
function initArticleLikeButton() {
  const articleLikeBtn = document.querySelector('.article-footer-actions .like-btn');
  if (!articleLikeBtn) return;

  const countEl = articleLikeBtn.querySelector('.count');
  if (!countEl) return;

  articleLikeBtn.addEventListener('click', () => {
    const current = Number(countEl.textContent.trim()) || 0;
    const next = current + 1;
    countEl.textContent = String(next);
    articleLikeBtn.classList.add('liked');
    articleLikeBtn.setAttribute('aria-label', `Liked this report (${next})`);
  });
}

/* -------------------------------------------------------------
   6. Blog Post Modal Reader
------------------------------------------------------------- */
const blogPostsData = {
  'meow': {
    title: 'How I Pwned My First HTB Machine — MEOW',
    category: 'CTF',
    badge: 'MEOW ✅',
    date: 'August 2026',
    author: 'Mohamed Nafees (LONEWOLF)',
    content: `
      <p>My first target on Hack The Box Starting Point was <strong>MEOW</strong>. Although it's classified as Very Easy, the methodology learned during this box laid the foundation for systematic target enumeration.</p>
      
      <h4>1. Reconnaissance & Port Scanning</h4>
      <p>I initiated an Nmap scan against the target IP address to discover open ports and running services:</p>
      <div class="code-block">nmap -sV -sC -oN meow_scan.txt [TARGET_IP]</div>
      <p>The scan revealed port <strong>23/tcp (Telnet)</strong> open.</p>

      <h4>2. Exploitation</h4>
      <p>Telnet is an unencrypted, legacy remote shell protocol. I connected to the target port via netcat / telnet client:</p>
      <div class="code-block">telnet [TARGET_IP] 23</div>
      <p>Prompted for login, I tested common default accounts. Entering <code>root</code> with no password immediately granted interactive root access to the target host!</p>

      <h4>3. Key Lessons Learned</h4>
      <ul>
        <li>Never expose legacy unencrypted management services like Telnet to untrusted networks.</li>
        <li>Default credentials and blank passwords remain a top security risk in legacy deployments.</li>
        <li>Proper Nmap service enumeration saves hours of blind guessing.</li>
      </ul>
    `
  },
  'otw': {
    title: 'OTW Bandit Levels 0-11: What I Learned',
    category: 'CTF',
    badge: 'OTW 🏆',
    date: 'August 2026',
    author: 'Mohamed Nafees (LONEWOLF)',
    content: `
      <p>Completing OverTheWire (OTW) Bandit levels 0 through 11 was an essential hands-on deep dive into Linux command-line mechanics, file permissions, decoding schemes, and system navigation.</p>

      <h4>Key Level Breakdown & Core Commands</h4>
      <ul>
        <li><strong>Level 0-3:</strong> File reading and hidden files (<code>cat</code>, <code>ls -la</code>, handling files with spaces/dashes <code>./-file</code>).</li>
        <li><strong>Level 4-7:</strong> Finding specific human-readable files by size and properties (<code>file *</code>, <code>find . -type f -size 1033c</code>, <code>grep</code>).</li>
        <li><strong>Level 8-9:</strong> Data processing and deduplication (<code>sort | uniq -u</code>, extracting readable strings from binary files using <code>strings</code>).</li>
        <li><strong>Level 10-11:</strong> Base64 decoding (<code>base64 -d</code>) and ROT13 cipher decryption using <code>tr 'A-Za-0-9'</code>.</li>
      </ul>

      <h4>Key Takeaway</h4>
      <p>Linux CLI fluently is non-negotiable for modern cybersecurity operators. Knowing how to filter, parse, and pipe data efficiently is 80% of a SOC Analyst's day-to-day work when analyzing log streams.</p>
    `
  },
  'kali': {
    title: 'Building a Hacker Terminal on Kali Linux',
    category: 'LINUX',
    badge: 'KALI 🐧',
    date: 'August 2026',
    author: 'Mohamed Nafees (LONEWOLF)',
    content: `
      <p>A look at how I customized my default Kali Linux installation into a fully equipped, high-efficiency operator workstation tailored for CTF speed and log analysis.</p>

      <h4>Customizations & Tooling Included:</h4>
      <ul>
        <li><strong>Zsh + Oh-My-Zsh:</strong> Installed custom terminal themes with active OpenVPN IP status prompt, fast command auto-suggestions, and syntax highlighting.</li>
        <li><strong>Conky System HUD:</strong> Desktop widget displaying real-time CPU/RAM usage, network traffic throughput, active OpenVPN tunnel details, and listening ports.</li>
        <li><strong>Tmux Matrix Config:</strong> Multi-pane terminal split workflow for concurrent Nmap scanning, packet capturing, and note taking.</li>
        <li><strong>Custom Bash Aliases:</strong> Quick shortcuts for standard Nmap profile commands, web dir busting with Gobuster, and python HTTP server spinning.</li>
      </ul>
    `
  },
  'zara': {
    title: 'What is Project ZARA? My Personal AI Journey',
    category: 'AI',
    badge: 'ZARA 🤖',
    date: 'August 2026',
    author: 'Mohamed Nafees (LONEWOLF)',
    content: `
      <p>Project ZARA is my custom-built, local-first artificial intelligence assistant developed in Python. Designed to run offline without cloud subscriptions or third-party telemetry, ZARA serves as my automated cyber intel research companion.</p>

      <h4>Features & Capabilities:</h4>
      <ul>
        <li><strong>Local LLM Backend:</strong> Powered by quantized GGUF models running locally on device via llama-cpp-python.</li>
        <li><strong>Cyber Recon Automation:</strong> Natural language interface to parse Nmap XML outputs, generate report summaries, and lookup CVE details.</li>
        <li><strong>Voice & Command Interface:</strong> Offline STT/TTS modules for seamless hands-free operation.</li>
      </ul>
    `
  },
  'soc': {
    title: 'SOC Analyst Fundamentals: Incident Response & Threat Hunting',
    category: 'SECURITY',
    badge: 'SOC 🛡️',
    date: 'August 2026',
    author: 'Mohamed Nafees (LONEWOLF)',
    content: `
      <p>Insights gathered during my BSc Cybersecurity & Digital Forensics degree at Kingston University London and my preparation as an ISC² Candidate.</p>

      <h4>Core Pillars of Blue Teaming</h4>
      <ul>
        <li><strong>Log Aggregation & SIEM:</strong> Understanding Windows Event Logs (Sysmon, Event ID 4624, 4625), Linux Syslog, and web server access logs.</li>
        <li><strong>Incident Response Lifecycle:</strong> Preparation → Identification → Containment → Eradication → Recovery → Lessons Learned.</li>
        <li><strong>Threat Hunting:</strong> Proactively searching for adversary TTPs mapped to the MITRE ATT&CK framework.</li>
      </ul>
    `
  }
};

function initBlogModals() {
  if(!document.querySelector('[data-post-id]'))return;
  const modalOverlay = document.createElement('div');
  modalOverlay.className = 'modal-overlay';
  modalOverlay.innerHTML = `
    <div class="modal-content glass-card">
      <button class="modal-close">&times;</button>
      <div id="modal-body"></div>
    </div>
  `;
  document.body.appendChild(modalOverlay);

  const modalBody = modalOverlay.querySelector('#modal-body');
  const closeBtn = modalOverlay.querySelector('.modal-close');

  closeBtn.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  function closeModal() {
    modalOverlay.classList.remove('active');
  }

  document.querySelectorAll('[data-post-id]').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const postId = trigger.getAttribute('data-post-id');
      const post = blogPostsData[postId];

      if (post) {
        modalBody.innerHTML = `
          <div style="margin-bottom: 1.5rem;">
            <span class="badge badge-active">${post.badge}</span>
            <span class="muted-text" style="font-family: var(--font-mono); margin-left: 10px; font-size: 0.85rem;">${post.date} | By ${post.author}</span>
          </div>
          <h2 class="gradient-text" style="font-size: 1.8rem; margin-bottom: 1rem;">${post.title}</h2>
          <div style="color: var(--text-main); font-size: 0.98rem; line-height: 1.7;">
            ${post.content}
          </div>
        `;
        modalOverlay.classList.add('active');
      }
    });
  });
}


function initOptionalGifs(){
 document.querySelectorAll('[data-gif-control]').forEach(button=>button.addEventListener('click',()=>{
  const image=document.getElementById(button.dataset.gifControl); if(!image)return;
  const playing=button.getAttribute('aria-pressed')==='true';
  if(playing){image.hidden=true;image.removeAttribute('src');button.textContent='Play illustration';}
  else{image.src=image.dataset.src;image.hidden=false;button.textContent='Stop illustration';}
  button.setAttribute('aria-pressed',String(!playing));
 }));
}
document.addEventListener('DOMContentLoaded',()=>{initBlogFilters();initBlogModals();initArticleLikeButton();initOptionalGifs();});
