const form = document.getElementById('searchForm');
    const input = document.getElementById('username');
    const leftCard = document.getElementById('leftCard');
    const rightCard = document.getElementById('rightCard');

    // Format ISO date into readable
    function formatDate(iso){
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, {year:'numeric',month:'short',day:'numeric'});
    }

    // Show a loading state
    function showLoading(){
      leftCard.innerHTML = '<div class="center"><div class="spinner" aria-hidden="true"></div></div>';
      rightCard.innerHTML = '<div class="center muted">Fetching repositories…</div>';
    }

    // Show a friendly error
    function showError(message){
      leftCard.innerHTML = '<div class="center muted">' + message + '</div>';
      rightCard.innerHTML = '';
    }

    // Render user profile info
    function renderProfile(user){
      leftCard.innerHTML = `
        <div class="profile">
          <div class="avatar" aria-hidden="true">
            <img src="${user.avatar_url}" alt="${user.login} avatar" />
          </div>
          <div class="name">${user.name ? user.name : ''}</div>
          <div class="nick">@${user.login}</div>
          <div class="bio">${user.bio ? user.bio : '<span class="muted">No bio</span>'}</div>

          <div class="stats" style="margin-top:12px;width:100%">
            <div class="stat"><div style="font-size:12px;color:var(--muted)">Repos</div>${user.public_repos}</div>
            <div class="stat"><div style="font-size:12px;color:var(--muted)">Followers</div>${user.followers}</div>
            <div class="stat"><div style="font-size:12px;color:var(--muted)">Following</div>${user.following}</div>
          </div>

          <div style="margin-top:12px;width:100%;text-align:left;font-size:13px;color:var(--muted)">
            ${user.location ? '📍 ' + user.location + '<br/>' : ''}
            ${user.company ? '🏢 ' + user.company + '<br/>' : ''}
            ${user.blog ? '🔗 <a class="link" href="' + (user.blog.startsWith('http') ? user.blog : 'https://' + user.blog) + '" target="_blank" rel="noopener">' + user.blog + '</a><br/>' : ''}
            <div style="margin-top:8px;font-size:12px">Account created: ${formatDate(user.created_at)}</div>
            <div style="margin-top:6px"><a class="link" href="${user.html_url}" target="_blank" rel="noopener">View on GitHub</a></div>
          </div>
        </div>
      `;
    }

    // Render repos (top N by stars)
    function renderRepos(repos){
      if(!repos || repos.length === 0){
        rightCard.innerHTML = '<div class="center muted">No public repositories.</div>';
        return;
      }
      // Build list HTML
      const list = repos.map(r => `
        <div class="repo" title="${r.name}">
          <div style="flex:1">
            <a href="${r.html_url}" target="_blank" rel="noopener">${r.name}</a>
            <small>${r.description ? r.description : ''}</small>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;min-width:86px">
            <div class="meta">
              <span>★ ${r.stargazers_count}</span>
              <span>🍴 ${r.forks_count}</span>
            </div>
            <div class="meta" style="margin-top:8px">${r.language ? r.language : ''}</div>
          </div>
        </div>
      `).join('');
      rightCard.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div class="muted">Top repositories</div><div class="muted">Showing up to 5</div></div><div class="repos-list">' + list + '</div>';
    }

    // Main fetch function
    async function fetchGitHubUser(username){
      // Prevent empty searches
      if(!username) return showError('Type a username first.');

      showLoading();
      try {
        // Fetch user profile
        const profileResp = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`);
        if(profileResp.status === 404){
          return showError('User not found. Try another username.');
        }
        if(profileResp.status === 403){
          // Possibly rate-limited
          return showError('Rate limit reached or request forbidden. Try again later or use a token.');
        }
        if(!profileResp.ok){
          return showError('Network or server error: ' + profileResp.statusText);
        }
        const user = await profileResp.json();
        renderProfile(user);

        // Fetch repos (up to 100) and pick top 5 by stars
        const reposResp = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100`);
        if(!reposResp.ok){
          // still show profile even if repos failed
          rightCard.innerHTML = '<div class="center muted">Could not fetch repositories.</div>';
          return;
        }
        const repos = await reposResp.json();
        // Sort descending by stars, then updated date fallback
        repos.sort((a,b) => (b.stargazers_count - a.stargazers_count) || (new Date(b.updated_at) - new Date(a.updated_at)));
        const top = repos.slice(0,5);
        renderRepos(top);

      } catch (err){
        console.error(err);
        showError('Unexpected error. Check console.');
      }
    }

    // Form submit handler
    form.addEventListener('submit', e => {
      e.preventDefault();
      const username = input.value.trim();
      fetchGitHubUser(username);
    });

    // Optional: quick keyboard-shortcut to focus input (press /)
    window.addEventListener('keydown', (e) => {
      if(e.key === '/' && document.activeElement !== input){
        e.preventDefault();
        input.focus();
      }
    });

    // Pre-fill with a demo user for convenience (comment out if you hate helpfulness)
    // input.value = 'octocat'; fetchGitHubUser('octocat');