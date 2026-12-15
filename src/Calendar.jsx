import { useEffect, useState } from 'react';

const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
const dayMs = 86_400_000;

function twoDigits(value) {
  return String(value).padStart(2, '0');
}

export function formatSchedule(value) {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);
  const { year, month, day, weekday, dayPeriod, hour, minute } = Object.fromEntries(
    parts.map(({ type, value: part }) => [type, part]),
  );
  const monthLabel = `${year}년 ${month}월`;
  const minutes = Number(minute) ? ` ${Number(minute)}분` : '';
  const ceremonyTime = `${weekday} ${dayPeriod} ${hour}시${minutes}`;
  const isoDate = `${year}-${twoDigits(month)}-${twoDigits(day)}`;
  const firstWeekday = new Date(Date.UTC(year, Number(month) - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const weeks = Array.from({ length: Math.ceil((firstWeekday + daysInMonth) / 7) }, (_, week) =>
    weekdays.map((_, column) => {
      const dayNumber = week * 7 + column - firstWeekday + 1;
      return dayNumber >= 1 && dayNumber <= daysInMonth ? dayNumber : null;
    }),
  );

  return {
    isoDate,
    dateLabel: isoDate.replaceAll('-', '.'),
    dateTime: `${monthLabel} ${day}일 ${ceremonyTime}`,
    ceremonyTime,
    ceremony: value,
    start: date.getTime(),
    midnight: Date.parse(`${isoDate}T00:00:00+09:00`),
    monthLabel,
    weddingDay: Number(day),
    weeks,
  };
}

function Countdown({ start, midnight, groom, bride }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer;
    function update() {
      clearTimeout(timer);
      const time = Date.now();
      setNow(time);
      if (time < start) {
        timer = setTimeout(update, 1000 - time % 1000);
      } else if (time < midnight + dayMs) {
        timer = setTimeout(update, midnight + dayMs - time);
      }
    }
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [start, midnight]);

  const seconds = Math.max(0, Math.ceil((start - now) / 1000));
  const daysLeft = Math.ceil((midnight - now) / dayMs);
  let summary = '저희의 결혼을 축복해 주셔서 감사합니다.';
  if (daysLeft > 0) {
    summary = (
      <>
        {`${groom} `}<span>♥</span>{` ${bride}의 결혼식이 `}
        <strong>{daysLeft}일</strong> 남았습니다.
      </>
    );
  } else if (daysLeft === 0) {
    summary = <><strong>오늘</strong>{`은 ${groom} `}<span>♥</span>{` ${bride}의 결혼식 날입니다.`}</>;
  }

  return (
    <>
      <div className="countdown" role="timer" aria-label="예식까지 남은 시간" hidden={!seconds}>
        <div>DAYS<b>{twoDigits(Math.floor(seconds / 86400))}</b></div><span aria-hidden="true">:</span>
        <div>HOUR<b>{twoDigits(Math.floor(seconds / 3600) % 24)}</b></div><span aria-hidden="true">:</span>
        <div>MIN<b>{twoDigits(Math.floor(seconds / 60) % 60)}</b></div><span aria-hidden="true">:</span>
        <div>SEC<b>{twoDigits(seconds % 60)}</b></div>
      </div>
      <p className="days-left">{summary}</p>
    </>
  );
}

export default function Calendar({ schedule, groom, bride }) {
  const { dateLabel, ceremonyTime, monthLabel, weddingDay, weeks } = schedule;
  return (
    <section id="schedule" className="calendar" aria-label="예식 일정">
      <div className="kicker" lang="en">Save the date</div>
      <h2><time dateTime={schedule.ceremony}>{dateLabel}</time></h2>
      <p className="ceremony-time" data-date-time="">{ceremonyTime}</p>
      <table aria-label={`${monthLabel} 예식 일정`}>
        <thead>
          <tr>{weekdays.map((day) => <th key={day} scope="col" abbr={`${day}요일`}>{day}</th>)}</tr>
        </thead>
        <tbody>
          {weeks.map((week, index) => (
            <tr key={index}>
              {week.map((day, column) => day === weddingDay ? (
                <td key={weekdays[column]} aria-label={`${day}일 예식일`}>
                  <strong className="wedding-day">{day}</strong>
                </td>
              ) : <td key={weekdays[column]}>{day}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <Countdown start={schedule.start} midnight={schedule.midnight} groom={groom} bride={bride} />
    </section>
  );
}
