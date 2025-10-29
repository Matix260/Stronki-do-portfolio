  document.getElementById('year').textContent = new Date().getFullYear();
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    els.forEach(el => io.observe(el));

    document.querySelector('form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      alert('Dzięki! Formularz jest w trybie demo. Podłącz własny endpoint (np. Formspree, n8n webhook lub serverless).');
    });

  // Calendar helpers for schedule buttons
  (() => {
    const polishWeekdayToIndex = {
      'Poniedziałek': 1, 'Wtorek': 2, 'Środa': 3, 'Czwartek': 4, 'Piątek': 5, 'Sobota': 6, 'Niedziela': 0,
      'Wtorek': 2, 'Środa': 3, 'Czwartek': 4
    };

    function nextDateForWeekday(weekdayName, timeStr) {
      const idx = polishWeekdayToIndex[weekdayName];
      if (idx === undefined) return null;
      const now = new Date();
      const today = now.getDay();
      // get distance in days
      let days = (idx - today + 7) % 7;
      if (days === 0) {
        // if the time already passed today, schedule for next week
        const [h, m] = timeStr.split(':').map(Number);
        const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
        if (t <= now) days = 7;
      }
      const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
      const [hh, mm] = timeStr.split(':').map(Number);
      target.setHours(hh, mm, 0, 0);
      return target;
    }

    function toYYYYMMDDTHHMMSSZ(date) {
      // returns UTC format for Google Calendar
      const pad = n => String(n).padStart(2, '0');
      return date.getUTCFullYear()
        + pad(date.getUTCMonth()+1)
        + pad(date.getUTCDate()) + 'T'
        + pad(date.getUTCHours()) + pad(date.getUTCMinutes()) + pad(date.getUTCSeconds()) + 'Z';
    }

    function buildICS(title, startDate, endDate, location, description=''){
      const dtstamp = toYYYYMMDDTHHMMSSZ(new Date());
      const dtstart = toYYYYMMDDTHHMMSSZ(startDate);
      const dtend = toYYYYMMDDTHHMMSSZ(endDate);
      const uid = 'dom-' + Math.random().toString(36).slice(2) + '@dominikas.pl';
      const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//dominikas//EN',
        'CALSCALE:GREGORIAN',
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${dtstamp}`,
        `DTSTART:${dtstart}`,
        `DTEND:${dtend}`,
        `SUMMARY:${title}`,
        `LOCATION:${location}`,
        `DESCRIPTION:${description}`,
        'END:VEVENT',
        'END:VCALENDAR'
      ];
      return lines.join('\r\n');
    }

    function onAddICS(e){
      const btn = e.currentTarget;
      const day = btn.dataset.day;
      const start = btn.dataset.start;
      const end = btn.dataset.end;
      const title = btn.dataset.title;
      const location = btn.dataset.location || '';
      const s = nextDateForWeekday(day, start);
      const en = nextDateForWeekday(day, end);
      if (!s || !en) { alert('Nie udało się utworzyć daty wydarzenia.'); return; }
      const ics = buildICS(title, s, en, location);
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.replace(/\s+/g,'-')}-${day}.ics`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    function onAddGCal(e){
      const btn = e.currentTarget;
      const day = btn.dataset.day;
      const start = btn.dataset.start;
      const end = btn.dataset.end;
      const title = btn.dataset.title;
      const location = btn.dataset.location || '';
      const s = nextDateForWeekday(day, start);
      const en = nextDateForWeekday(day, end);
      if (!s || !en) { alert('Nie udało się utworzyć daty wydarzenia.'); return; }
      const dates = `${toYYYYMMDDTHHMMSSZ(s)}/${toYYYYMMDDTHHMMSSZ(en)}`;
      const url = new URL('https://calendar.google.com/calendar/r/eventedit');
      url.searchParams.set('text', title);
      url.searchParams.set('dates', dates);
      url.searchParams.set('location', location);
      window.open(url.toString(), '_blank');
    }

    // Single button behavior: on phones open platform-appropriate target
    function isIOS(){
      const ua = navigator.userAgent || navigator.vendor || window.opera;
      return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
    }

    document.querySelectorAll('.add-calendar').forEach(b => {
      b.addEventListener('click', (ev) => {
        if (isIOS()) return onAddICS(ev);
        return onAddGCal(ev);
      });
    });
  })();