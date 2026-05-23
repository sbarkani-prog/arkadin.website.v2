/* ═══════════════════════════════════════════
   ARKADIN · Professional Website · JS
   ═══════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  // ── Navbar scroll effect
  const navbar = document.getElementById('navbar');
  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  // ── Mobile hamburger
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navLinks.classList.toggle('open');
    document.body.style.overflow = navLinks.classList.contains('open') ? 'hidden' : '';
  });

  // Close nav on link click
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('active');
      navLinks.classList.remove('open');
      document.body.style.overflow = '';
    });
  });

  // ── Smooth active nav highlight
  const sections = document.querySelectorAll('section[id]');
  const navAnchors = document.querySelectorAll('.nav-links a:not(.nav-cta)');

  const observeSections = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navAnchors.forEach(a => a.classList.remove('active'));
        const active = document.querySelector(`.nav-links a[href="#${entry.target.id}"]`);
        if (active) active.classList.add('active');
      }
    });
  }, { threshold: 0.4 });

  sections.forEach(s => observeSections.observe(s));

  // ── Animated counters
  const counters = document.querySelectorAll('.stat-num[data-target]');

  const animateCounter = (el) => {
    const target = parseInt(el.dataset.target, 10);
    const duration = 1800;
    const start = performance.now();
    const update = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target);
      if (progress < 1) requestAnimationFrame(update);
      else el.textContent = target;
    };
    requestAnimationFrame(update);
  };

  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(c => counterObserver.observe(c));

  // ── Scroll reveal
  const revealEls = document.querySelectorAll(
    '.service-card, .testi-card, .step, .why-item, .wcard, .about-card, .contact-item'
  );

  revealEls.forEach(el => el.classList.add('reveal'));

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, 80 * (Array.from(revealEls).indexOf(entry.target) % 4));
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  revealEls.forEach(el => revealObserver.observe(el));

  // ── Also reveal section headers
  document.querySelectorAll('.section-header, .about-text, .why-text, .contact-info').forEach(el => {
    el.classList.add('reveal');
    revealObserver.observe(el);
  });

  // ── Animate wcard progress bars on entry
  const bars = document.querySelectorAll('.wcard-fill');
  const barObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const target = entry.target.style.width;
        entry.target.style.width = '0%';
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            entry.target.style.width = target;
          });
        });
        barObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  bars.forEach(b => {
    const w = b.style.width;
    b.style.width = '0%';
    barObserver.observe(b);
    b.dataset.width = w;
  });

  // ── Contact form submit → Servlet /contact
  const form      = document.getElementById('contactForm');
  const submitBtn = document.getElementById('submitBtn');
  const formAlert = document.getElementById('formAlert');

  const showAlert = (msg, type) => {
    formAlert.textContent = msg;
    formAlert.className = 'form-alert form-alert--' + type;
    formAlert.style.display = 'block';
  };

  const hideAlert = () => {
    formAlert.style.display = 'none';
    formAlert.className = 'form-alert';
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();

    // Validation côté client
    const fname   = form.fname.value.trim();
    const lname   = form.lname.value.trim();
    const email   = form.email.value.trim();
    const message = form.message.value.trim();

    if (!fname || !lname || !email || !message) {
      showAlert('Veuillez remplir tous les champs obligatoires (*).', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAlert('Veuillez saisir une adresse email valide.', 'error');
      return;
    }

    // État chargement
    const originalHTML = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span> Envoi en cours…';

    try {
      const data = new URLSearchParams(new FormData(form));
      const res  = await fetch('contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: data.toString()
      });

      const json = await res.json();

      if (res.ok && json.success) {
        submitBtn.innerHTML = '✓ Message envoyé !';
        submitBtn.style.background = 'linear-gradient(135deg, #16a34a, #22c55e)';
        showAlert('Votre message a bien été envoyé. Nous vous répondrons sous 24h.', 'success');
        form.reset();
        setTimeout(() => {
          submitBtn.innerHTML = originalHTML;
          submitBtn.style.background = '';
          submitBtn.disabled = false;
          hideAlert();
        }, 5000);
      } else {
        throw new Error(json.error || 'Erreur serveur');
      }
    } catch (err) {
      submitBtn.innerHTML = originalHTML;
      submitBtn.disabled = false;
      showAlert('Une erreur est survenue. Veuillez réessayer ou nous contacter directement par email.', 'error');
    }
  });

  // ── Parallax subtle effect on hero shapes
  const shapes = document.querySelectorAll('.hero-shape');
  window.addEventListener('mousemove', (e) => {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const dx = (e.clientX - cx) / cx;
    const dy = (e.clientY - cy) / cy;
    shapes.forEach((s, i) => {
      const factor = (i + 1) * 8;
      s.style.transform = `translate(${dx * factor}px, ${dy * factor}px)`;
    });
  }, { passive: true });

});
