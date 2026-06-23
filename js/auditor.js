/* Aura Accessibility Code Auditor Engine */

const AccessibilityAuditor = {
  init() {
    this.bindUI();
  },

  auditHTML(htmlString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');
    
    const results = {
      score: 100,
      errors: [],
      warnings: [],
      passes: [],
      rating: 'Excellent',
      summary: 'Your layout matches major accessibility standards.'
    };

    // Rule 1: Image Alt Attributes
    const images = doc.querySelectorAll('img');
    images.forEach(img => {
      const src = img.getAttribute('src') || 'image.png';
      const codeSnippet = img.outerHTML;

      if (!img.hasAttribute('alt')) {
        results.errors.push({
          type: 'error',
          rule: 'Missing alt attribute',
          desc: 'Image elements must have an `alt` attribute to provide text descriptions for screen readers.',
          code: codeSnippet,
          recommend: `Add an alt attribute describing the image. E.g., <img src="${src}" alt="Short description of the photo">`
        });
      } else {
        const altText = img.getAttribute('alt').trim();
        if (altText === '') {
          // Empty alt is okay for decorative, unless it's inside an anchor (link)
          if (img.closest('a')) {
            results.errors.push({
              type: 'error',
              rule: 'Decorative image in active link',
              desc: 'An image inside a link cannot have an empty alt attribute, as the link becomes unreadable to screen readers.',
              code: codeSnippet,
              recommend: 'Provide descriptive alt text detailing the destination of the link.'
            });
          } else {
            results.passes.push({
              rule: 'Decorative Image Alt',
              desc: `Image has empty alt attribute (alt="") which correctly hides it from screen readers as decorative: ${src}`
            });
          }
        } else {
          results.passes.push({
            rule: 'Descriptive Image Alt',
            desc: `Image has valid alt text: "${altText}"`
          });
        }
      }
    });

    // Rule 2: Generic Anchor text / Empty links
    const links = doc.querySelectorAll('a');
    const genericPhrases = ['click here', 'click', 'read more', 'learn more', 'link', 'more', 'go'];
    
    links.forEach(a => {
      const codeSnippet = a.outerHTML;
      const text = a.textContent.trim().toLowerCase();
      
      if (!text && !a.hasAttribute('aria-label') && !a.querySelector('img[alt]')) {
        results.errors.push({
          type: 'error',
          rule: 'Empty link element',
          desc: 'Links must have descriptive text content, an image with alt text, or an `aria-label` to specify their target.',
          code: codeSnippet,
          recommend: 'Add readable text within the anchor tag or insert an aria-label attribute. E.g., <a href="/details" aria-label="Read details page">...</a>'
        });
      } else if (genericPhrases.includes(text)) {
        results.warnings.push({
          type: 'warning',
          rule: 'Generic link label text',
          desc: `Link text "${a.textContent}" is generic and does not convey context when read out of order by a screen reader.`,
          code: codeSnippet,
          recommend: `Change the link text to describe where it leads. E.g., change "click here" to "Download the financial report".`
        });
      } else if (text) {
        results.passes.push({
          rule: 'Descriptive Link Label',
          desc: `Link has clear descriptive text: "${a.textContent}"`
        });
      }
    });

    // Rule 3: Form Input Labels
    const inputs = doc.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]), textarea, select');
    inputs.forEach(input => {
      const codeSnippet = input.outerHTML;
      const id = input.getAttribute('id');
      const placeholder = input.getAttribute('placeholder') || 'input';
      
      let hasLabel = false;

      // Check wrapped in <label>
      if (input.closest('label')) {
        hasLabel = true;
      }
      
      // Check ID matching for attribute
      if (!hasLabel && id) {
        const associatedLabel = doc.querySelector(`label[for="${id}"]`);
        if (associatedLabel) hasLabel = true;
      }

      // Check ARIA labels
      if (!hasLabel && (input.hasAttribute('aria-label') || input.hasAttribute('aria-labelledby'))) {
        hasLabel = true;
      }

      if (!hasLabel) {
        results.errors.push({
          type: 'error',
          rule: 'Input field missing form label',
          desc: 'Form controls must have an associated text label (via <label for="..."> or aria-label) so screen readers can describe the input fields.',
          code: codeSnippet,
          recommend: id 
            ? `Create a label tag pointing to this input ID: <label for="${id}">Enter value:</label>`
            : `Add an id and a matching label, or supply an aria-label attribute. E.g., <input type="text" aria-label="Search site">`
        });
      } else {
        results.passes.push({
          rule: 'Labeled Form Control',
          desc: `Form input control is correctly labeled (placeholder: "${placeholder}")`
        });
      }
    });

    // Rule 4: Headings Hierarchy Structure
    const headings = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
    let h1Count = 0;
    let prevLevel = 0;

    headings.forEach(h => {
      const level = parseInt(h.tagName.substring(1));
      const codeSnippet = h.outerHTML;

      if (level === 1) h1Count++;

      // Check for skipped header level (e.g. h1 to h3)
      if (prevLevel > 0 && level > prevLevel + 1) {
        results.warnings.push({
          type: 'warning',
          rule: 'Heading level skip hierarchy',
          desc: `Heading hierarchy skipped from <h${prevLevel}> straight to <h${level}>, violating structure guidelines.`,
          code: codeSnippet,
          recommend: `Change this header to an <h${prevLevel + 1}> tag to preserve outline structure.`
        });
      }
      prevLevel = level;
    });

    if (h1Count > 1) {
      results.warnings.push({
        type: 'warning',
        rule: 'Multiple H1 Headings',
        desc: `Pasted snippet contains ${h1Count} <h1> elements. A page should ideally contain exactly one main <h1> landmark for orientation.`,
        code: `Found ${h1Count} main headings in text.`,
        recommend: 'Downgrade secondary <h1> tags to <h2> tags, reserving the <h1> for the main page header.'
      });
    }

    // Rule 5: Buttons missing labels
    const buttons = doc.querySelectorAll('button');
    buttons.forEach(btn => {
      const codeSnippet = btn.outerHTML;
      const text = btn.textContent.trim();
      
      if (!text && !btn.hasAttribute('aria-label') && !btn.querySelector('i')) {
        results.errors.push({
          type: 'error',
          rule: 'Invisible button content',
          desc: 'Buttons must have descriptive labels so screen readers can explain their actions.',
          code: codeSnippet,
          recommend: 'Add descriptive text content inside the tag, or append an aria-label attribute. E.g., <button aria-label="Submit Form">...</button>'
        });
      } else {
        results.passes.push({
          rule: 'Descriptive Button',
          desc: `Button element has legible label: "${text || btn.getAttribute('aria-label') || 'Icon Button'}"`
        });
      }
    });

    // Calculate final rating score
    // Errors deduct 15 points, Warnings deduct 8 points
    const deductions = (results.errors.length * 15) + (results.warnings.length * 8);
    results.score = Math.max(0, 100 - deductions);

    // Rate based on score
    if (results.score >= 90) {
      results.rating = 'Excellent Rating';
      results.summary = 'Excellent layout! Your code respects almost all WCAG accessibility guidelines.';
    } else if (results.score >= 70) {
      results.rating = 'Good Rating';
      results.summary = 'Good structure, but some issues should be corrected to ensure full screen-reader accessibility.';
    } else if (results.score >= 45) {
      results.rating = 'Needs Improvement';
      results.summary = 'Several accessibility violations found. Keyboard-only and blind users will encounter difficulty navigating.';
    } else {
      results.rating = 'Critical Access Violations';
      results.summary = 'Severe issues found. Form actions, links, and imagery lack vital accessibility descriptions and structures.';
    }

    return results;
  },

  displayReport(results) {
    const emptyState = document.getElementById('audit-empty-state');
    const dataPane = document.getElementById('audit-results-data');
    
    if (emptyState && dataPane) {
      emptyState.classList.add('hidden');
      dataPane.classList.remove('hidden');
    }

    // Update Score Circle and counters
    const scoreNum = document.getElementById('audit-score-num');
    const scoreFill = document.getElementById('audit-score-fill');
    const ratingTitle = document.getElementById('audit-rating-title');
    const summaryText = document.getElementById('audit-summary-text');

    if (scoreNum) scoreNum.innerText = results.score;
    if (ratingTitle) ratingTitle.innerText = results.rating;
    if (summaryText) summaryText.innerText = results.summary;

    if (scoreFill) {
      // Stroke dasharray represents 2 * PI * r = 2 * 3.14 * 50 = 314
      // Dashoffset represents the remaining value (score percentage of 314)
      const offset = 314 - (results.score / 100) * 314;
      scoreFill.style.strokeDashoffset = offset;
      
      // Update gauge color based on score health
      if (results.score >= 90) {
        scoreFill.style.stroke = "var(--color-success)";
      } else if (results.score >= 70) {
        scoreFill.style.stroke = "var(--color-info)";
      } else if (results.score >= 45) {
        scoreFill.style.stroke = "var(--color-warning)";
      } else {
        scoreFill.style.stroke = "var(--color-error)";
      }
    }

    // Set counters
    const cErrors = document.getElementById('count-errors');
    const cWarnings = document.getElementById('count-warnings');
    const cPasses = document.getElementById('count-passes');

    if (cErrors) cErrors.innerText = results.errors.length;
    if (cWarnings) cWarnings.innerText = results.warnings.length;
    if (cPasses) cPasses.innerText = results.passes.length;

    // Build lists
    const listContainer = document.getElementById('audit-list');
    if (listContainer) {
      listContainer.innerHTML = '';

      // Add errors
      results.errors.forEach(err => {
        listContainer.appendChild(this.createAuditItemHTML(err, 'audit-err', 'fa-solid fa-circle-xmark text-error'));
      });

      // Add warnings
      results.warnings.forEach(warn => {
        listContainer.appendChild(this.createAuditItemHTML(warn, 'audit-warn', 'fa-solid fa-triangle-exclamation text-warning'));
      });

      // Add passes (collapsed summary for visual simplicity)
      if (results.passes.length > 0) {
        const passSummaryCard = document.createElement('div');
        passSummaryCard.className = 'audit-item audit-pass';
        passSummaryCard.innerHTML = `
          <div class="audit-item-header">
            <span><i class="fa-solid fa-circle-check" style="color: var(--color-success);"></i> Verification Passes (${results.passes.length} Checks)</span>
          </div>
          <p class="audit-item-desc">Aura verified that ${results.passes.length} tags meet standards. E.g. ${results.passes[0].desc}.</p>
        `;
        listContainer.appendChild(passSummaryCard);
      }
    }
  },

  escapeHTML(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  createAuditItemHTML(item, className, iconClass) {
    const wrapper = document.createElement('div');
    wrapper.className = `audit-item ${className}`;
    
    // Escape ALL fields that may contain HTML example code
    const escapedCode = this.escapeHTML(item.code);
    const escapedDesc = this.escapeHTML(item.desc);
    const escapedRecommend = this.escapeHTML(item.recommend);

    wrapper.innerHTML = `
      <div class="audit-item-header">
        <span><i class="${iconClass}"></i> ${item.rule}</span>
      </div>
      <p class="audit-item-desc">${escapedDesc}</p>
      <div class="audit-item-code">${escapedCode}</div>
      <div class="audit-item-recommend">
        <i class="fa-solid fa-lightbulb"></i> <strong>Fix Suggestion:</strong> ${escapedRecommend}
      </div>
    `;

    return wrapper;
  },

  bindUI() {
    const runBtn = document.getElementById('run-audit-btn');
    if (runBtn) {
      runBtn.addEventListener('click', () => {
        const input = document.getElementById('auditor-code-input');
        if (input) {
          const code = input.value.trim();
          if (!code) {
            alert('Please paste some HTML code to run the audit.');
            return;
          }
          
          runBtn.disabled = true;
          SettingsManager.notify("Running accessibility scanner...");
          
          setTimeout(() => {
            const report = this.auditHTML(code);
            this.displayReport(report);
            runBtn.disabled = false;
          }, 800);
        }
      });
    }
  }
};

window.addEventListener('DOMContentLoaded', () => {
  AccessibilityAuditor.init();
});
