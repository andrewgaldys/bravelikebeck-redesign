/* Brave Like Beck Foundation — site scripts */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header: subtle shadow once the page scrolls ---------- */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 4); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    var desktop = window.matchMedia('(min-width: 980px)');
    var onBreakpoint = function () { if (desktop.matches) setOpen(false); };
    if (desktop.addEventListener) desktop.addEventListener('change', onBreakpoint);
    else desktop.addListener(onBreakpoint);
  }

  /* ---------- Reveal sections as they scroll into view ---------- */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Hero slideshow ---------- */
  document.querySelectorAll('[data-slideshow]').forEach(function (show) {
    var slides = show.querySelectorAll('.slide');
    var dots = show.querySelectorAll('.slide-dot');
    if (slides.length < 2) return;

    var index = 0;
    var timer = null;
    var delay = 6000; // keep in sync with --slide-time in styles.css

    var setDot = function (i, active) {
      if (!dots[i]) return;
      dots[i].classList.toggle('is-active', active);
      dots[i].setAttribute('aria-pressed', String(active));
    };
    var go = function (next) {
      slides[index].classList.remove('is-active');
      setDot(index, false);
      void show.offsetWidth; // restart the progress bar even when re-selecting the same slide
      index = (next + slides.length) % slides.length;
      slides[index].classList.add('is-active');
      setDot(index, true);
    };
    var stop = function () { clearInterval(timer); timer = null; };
    var play = function () {
      if (reduceMotion) return;
      stop();
      timer = setInterval(function () { go(index + 1); }, delay);
    };

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () { go(i); play(); });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else { go(index); play(); }
    });

    go(0);
    play();
  });

  /* ---------- Donation form (front end only) ---------- */
  var donateForm = document.getElementById('donate-form');
  if (donateForm) {
    var otherWrap = donateForm.querySelector('.other-amount');
    var otherInput = donateForm.querySelector('#other-amount');
    var amountLabel = donateForm.querySelector('[data-amount-label]');

    var selectedAmount = function () { return donateForm.querySelector('input[name="amount"]:checked'); };
    var amountValue = function () {
      var choice = selectedAmount();
      if (!choice) return 0;
      var value = choice.value === 'other' ? parseFloat(otherInput.value) : parseFloat(choice.value);
      return isFinite(value) && value > 0 ? value : 0;
    };
    var formatAmount = function (value) {
      var whole = value % 1 === 0;
      return '$' + value.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
    };
    var refresh = function () {
      var choice = selectedAmount();
      var isOther = !!choice && choice.value === 'other';
      otherWrap.hidden = !isOther;
      otherInput.required = isOther;
      var value = amountValue();
      amountLabel.textContent = value ? formatAmount(value) : '';
    };

    donateForm.addEventListener('change', function (e) {
      refresh();
      if (e.target.name === 'amount' && e.target.value === 'other') otherInput.focus();
    });
    otherInput.addEventListener('input', refresh);

    donateForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var amount = amountValue();
      if (!amount) { otherInput.focus(); return; }
      var donation = {
        frequency: donateForm.querySelector('input[name="frequency"]:checked').value, // "one-time" | "monthly"
        amount: amount
      };
      // TODO (backend): hand `donation` to the payment processor here
      // (e.g. Stripe Checkout, Givebutter or PayPal), then send the donor to
      // donation-thank-you-page.html?name=...&amount=...&number=...
      console.info('Donation form submitted — no payment processor connected yet.', donation);
    });

    refresh();
  }

  /* ---------- Volunteer form (front end only) ---------- */
  var volunteerForm = document.getElementById('volunteer-form');
  if (volunteerForm) {
    var interestBoxes = Array.prototype.slice.call(volunteerForm.querySelectorAll('input[name="interests"]'));
    // At least one interest is required: keep the first box required until something is ticked.
    var syncInterests = function () {
      var anyChecked = interestBoxes.some(function (box) { return box.checked; });
      interestBoxes.forEach(function (box, i) { box.required = !anyChecked && i === 0; });
    };
    interestBoxes.forEach(function (box) { box.addEventListener('change', syncInterests); });
    syncInterests();

    volunteerForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new FormData(volunteerForm);
      var application = {
        firstName: data.get('first_name'),
        lastName: data.get('last_name'),
        email: data.get('email'),
        phone: data.get('phone'),
        interests: data.getAll('interests')
      };
      // TODO (backend): send `application` to the form service / CRM of your choice
      // (e.g. Formspree, Netlify Forms, a serverless function or Google Sheets).
      console.info('Volunteer application submitted — no backend connected yet.', application);
    });
  }

  /* ---------- Donation thank-you page: fill in details passed in the URL ---------- */
  if (document.querySelector('[data-donor-name]')) {
    var params = new URLSearchParams(window.location.search);
    var fill = function (selector, value) {
      var el = document.querySelector(selector);
      if (el && value) el.textContent = value;
    };
    var amount = params.get('amount');
    var number = params.get('number');
    fill('[data-donor-name]', params.get('name'));
    fill('[data-donation-amount]', amount && (amount.charAt(0) === '$' ? amount : '$' + amount));
    fill('[data-donation-number]', number && (number.charAt(0) === '#' ? number : '#' + number));
  }
})();
