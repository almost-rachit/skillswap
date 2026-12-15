export function formatCredits(count: number): string {
    return `${count} ${count === 1 ? "credit" : "credits"}`;
}

export function formatSignedCredits(amount: number): string {
    if (amount > 0) {
        return `+${formatCredits(amount)}`;
    }
    if (amount < 0) {
        return `-${formatCredits(Math.abs(amount))}`;
    }
    return "0 credits";
}

export function formatDurationHuman(minutes: number): string {
    if (minutes <= 0) {
        return "0 minutes";
    }
    if (minutes < 60) {
        return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
    }
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (remainder === 0) {
        return `${hours} ${hours === 1 ? "hour" : "hours"}`;
    }
    return `${hours} hr ${remainder} min`;
}

export function formatShortDurationHuman(minutes: number): string {
    if (minutes <= 0) {
        return "0 min";
    }
    if (minutes < 60) {
        return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (remainder === 0) {
        return `${hours} hr`;
    }
    return `${hours} hr ${remainder} min`;
}

function getLocalDayKey(timestamp: number): string {
    const d = new Date(timestamp);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function formatFriendlyDayPrefix(
    timestamp: number,
    now: number = Date.now(),
): string {
    const key = getLocalDayKey(timestamp);
    if (key === getLocalDayKey(now)) {
        return "Today";
    }
    if (key === getLocalDayKey(now + 24 * 3_600_000)) {
        return "Tomorrow";
    }
    return new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
    }).format(timestamp);
}

export function formatFriendlyDateTime(
    timestamp: number,
    now: number = Date.now(),
): string {
    const dayPrefix = formatFriendlyDayPrefix(timestamp, now);
    const timePart = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    }).format(timestamp);

    if (dayPrefix === "Today" || dayPrefix === "Tomorrow") {
        return `${dayPrefix}, ${timePart}`;
    }
    return `${dayPrefix} · ${timePart}`;
}

export function formatFriendlyDateTimeRange(
    startTime: number,
    endTime: number,
    now: number = Date.now(),
): string {
    const dayPrefix = formatFriendlyDayPrefix(startTime, now);
    const timeFmt = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });
    const range = `${timeFmt.format(startTime)} to ${timeFmt.format(endTime)}`;
    if (dayPrefix === "Today" || dayPrefix === "Tomorrow") {
        return `${dayPrefix}, ${range}`;
    }
    return `${dayPrefix} · ${range}`;
}
