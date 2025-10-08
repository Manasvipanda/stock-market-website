/**
 * Market Hours Utility
 * Handles market open/close time validation for US stock exchanges
 */

class MarketHours {
  constructor() {
    // US Eastern Time Zone
    this.TIMEZONE = 'America/New_York';

    // Regular market hours (9:30 AM - 4:00 PM ET)
    this.MARKET_OPEN_HOUR = 9;
    this.MARKET_OPEN_MINUTE = 30;
    this.MARKET_CLOSE_HOUR = 16;
    this.MARKET_CLOSE_MINUTE = 0;

    // Extended hours (4:00 AM - 8:00 PM ET)
    this.EXTENDED_OPEN_HOUR = 4;
    this.EXTENDED_CLOSE_HOUR = 20;

    // Weekend and holidays
    this.WEEKENDS = [0, 6]; // Sunday = 0, Saturday = 6
  }

  /**
   * Check if market is currently open for regular trading
   * @returns {boolean} True if market is open
   */
  isMarketOpen() {
    const now = new Date();
    const easternTime = new Date(now.toLocaleString("en-US", {timeZone: this.TIMEZONE}));

    // Check if it's a weekend
    if (this.WEEKENDS.includes(easternTime.getDay())) {
      return false;
    }

    // Check if it's a holiday
    if (this.isHoliday(easternTime)) {
      return false;
    }

    const hour = easternTime.getHours();
    const minute = easternTime.getMinutes();
    const currentMinutes = hour * 60 + minute;

    const openMinutes = this.MARKET_OPEN_HOUR * 60 + this.MARKET_OPEN_MINUTE;
    const closeMinutes = this.MARKET_CLOSE_HOUR * 60 + this.MARKET_CLOSE_MINUTE;

    return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
  }

  /**
   * Check if market is in extended hours
   * @returns {boolean} True if market is in extended hours
   */
  isExtendedHours() {
    const now = new Date();
    const easternTime = new Date(now.toLocaleString("en-US", {timeZone: this.TIMEZONE}));

    // Check if it's a weekend
    if (this.WEEKENDS.includes(easternTime.getDay())) {
      return false;
    }

    const hour = easternTime.getHours();
    const minute = easternTime.getMinutes();

    // Pre-market: 4:00 AM - 9:30 AM ET
    const isPreMarket = hour >= this.EXTENDED_OPEN_HOUR && hour < this.MARKET_OPEN_HOUR ||
                       (hour === this.MARKET_OPEN_HOUR && minute < this.MARKET_OPEN_MINUTE);

    // After-hours: 4:00 PM - 8:00 PM ET
    const isAfterHours = hour >= this.MARKET_CLOSE_HOUR && hour < this.EXTENDED_CLOSE_HOUR;

    return isPreMarket || isAfterHours;
  }

  /**
   * Get market status
   * @returns {object} Market status information
   */
  getMarketStatus() {
    const now = new Date();
    const easternTime = new Date(now.toLocaleString("en-US", {timeZone: this.TIMEZONE}));

    const isOpen = this.isMarketOpen();
    const isExtended = this.isExtendedHours();
    const isWeekend = this.WEEKENDS.includes(easternTime.getDay());
    const isHoliday = this.isHoliday(easternTime);

    let status = 'closed';
    let message = 'Market is closed';

    if (isHoliday) {
      status = 'holiday';
      message = 'Market is closed for holiday';
    } else if (isWeekend) {
      status = 'weekend';
      message = 'Market is closed for weekend';
    } else if (isOpen) {
      status = 'open';
      message = 'Market is open for trading';
    } else if (isExtended) {
      status = 'extended';
      message = 'Extended hours trading';
    } else {
      // Calculate next open time
      const nextOpen = this.getNextMarketOpen();
      message = `Market opens at ${nextOpen.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: this.TIMEZONE
      })} ET`;
    }

    return {
      status,
      message,
      isOpen,
      isExtended,
      currentTime: easternTime.toISOString(),
      timezone: this.TIMEZONE,
      nextOpen: this.getNextMarketOpen().toISOString()
    };
  }

  /**
   * Get next market open time
   * @returns {Date} Next market open time
   */
  getNextMarketOpen() {
    const now = new Date();
    const easternTime = new Date(now.toLocaleString("en-US", {timeZone: this.TIMEZONE}));

    let nextOpen = new Date(easternTime);

    // If it's weekend, move to Monday
    while (this.WEEKENDS.includes(nextOpen.getDay())) {
      nextOpen.setDate(nextOpen.getDate() + 1);
    }

    // If it's a holiday, move to next day
    while (this.isHoliday(nextOpen)) {
      nextOpen.setDate(nextOpen.getDate() + 1);
      // Skip weekends
      while (this.WEEKENDS.includes(nextOpen.getDay())) {
        nextOpen.setDate(nextOpen.getDate() + 1);
      }
    }

    // Set to market open time
    nextOpen.setHours(this.MARKET_OPEN_HOUR, this.MARKET_OPEN_MINUTE, 0, 0);

    // If current time is after today's market open, move to tomorrow
    if (easternTime >= nextOpen) {
      nextOpen.setDate(nextOpen.getDate() + 1);

      // Skip weekends and holidays
      while (this.WEEKENDS.includes(nextOpen.getDay()) || this.isHoliday(nextOpen)) {
        nextOpen.setDate(nextOpen.getDate() + 1);
      }

      nextOpen.setHours(this.MARKET_OPEN_HOUR, this.MARKET_OPEN_MINUTE, 0, 0);
    }

    return nextOpen;
  }

  /**
   * Check if given date is a holiday
   * @param {Date} date - Date to check
   * @returns {boolean} True if holiday
   */
  isHoliday(date) {
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();

    // New Year's Day
    if (month === 0 && day === 1) return true;

    // Martin Luther King Jr. Day (3rd Monday in January)
    if (month === 0 && this.getNthWeekdayOfMonth(year, 0, 1, 3) === day) return true;

    // Presidents' Day (3rd Monday in February)
    if (month === 1 && this.getNthWeekdayOfMonth(year, 1, 1, 3) === day) return true;

    // Good Friday (complex calculation, simplified for now)
    // Memorial Day (last Monday in May)
    if (month === 4 && this.getLastWeekdayOfMonth(year, 4, 1) === day) return true;

    // Independence Day
    if (month === 6 && day === 4) return true;

    // Labor Day (1st Monday in September)
    if (month === 8 && this.getNthWeekdayOfMonth(year, 8, 1, 1) === day) return true;

    // Thanksgiving (4th Thursday in November)
    if (month === 10 && this.getNthWeekdayOfMonth(year, 10, 4, 4) === day) return true;

    // Christmas
    if (month === 11 && day === 25) return true;

    return false;
  }

  /**
   * Get nth weekday of month
   * @param {number} year
   * @param {number} month
   * @param {number} weekday - 0=Sunday, 1=Monday, etc.
   * @param {number} n - nth occurrence
   * @returns {number} Day of month
   */
  getNthWeekdayOfMonth(year, month, weekday, n) {
    const firstDay = new Date(year, month, 1);
    const firstWeekday = firstDay.getDay();
    const offset = (weekday - firstWeekday + 7) % 7;
    return 1 + offset + (n - 1) * 7;
  }

  /**
   * Get last weekday of month
   * @param {number} year
   * @param {number} month
   * @param {number} weekday - 0=Sunday, 1=Monday, etc.
   * @returns {number} Day of month
   */
  getLastWeekdayOfMonth(year, month, weekday) {
    const lastDay = new Date(year, month + 1, 0);
    const lastWeekday = lastDay.getDay();
    const offset = (lastWeekday - weekday + 7) % 7;
    return lastDay.getDate() - offset;
  }

  /**
   * Get time until next market open
   * @returns {object} Time remaining
   */
  getTimeUntilOpen() {
    const nextOpen = this.getNextMarketOpen();
    const now = new Date();
    const diff = nextOpen - now;

    if (diff <= 0) return { hours: 0, minutes: 0 };

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    return { hours, minutes };
  }
}

module.exports = new MarketHours();
