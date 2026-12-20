# FlexFit Studio

A full-stack gym class booking and membership management system designed for a single fitness studio.

FlexFit Studio allows members to browse and book fitness classes, manage memberships, track attendance, and join waitlists. Staff and administrators can manage classes, members, payments, trainers, attendance, corporate memberships, announcements, and operational reports.

The project uses **Next.js, React, TypeScript, tRPC, Drizzle ORM, and SQLite**.

---

## Overview

FlexFit Studio models the day-to-day operations of a modern gym or fitness studio through a single web application.

The system supports multiple user roles:

- **Members** – browse classes, manage memberships, make bookings, view attendance, and manage waitlists.
- **Trainers** – access trainer-related schedules and class information.
- **Staff/Admins** – manage members, classes, payments, attendance, reports, announcements, and other studio operations.
- **Corporate users/workflows** – support company-funded class credit pools that employees can use for bookings.

The application uses a local SQLite database, making it simple to run without configuring an external database server.

---

# Key Features

## 1. Class Scheduling

Members can browse the studio's upcoming class schedule.

Each class contains information such as:

- Class name
- Description
- Trainer
- Studio/room
- Start time
- Duration
- Capacity
- Credit cost
- Number of available spots
- Booking status

The system also prevents cancelled classes from appearing as normal bookable classes.

---

## 2. Class Booking

Members can book available classes using their membership credits.

The booking flow checks the relevant booking and membership information before creating a booking.

The system also handles situations such as:

- Class capacity
- Existing bookings
- Membership availability
- Remaining class credits
- Cancelled classes
- Booking status

Bookings can have different states such as:

- `booked`
- `attended`
- `cancelled`
- `no_show`

This allows the application to track the complete lifecycle of a class booking.

---

## 3. Membership Management

Members can purchase and use different membership plans.

Example plans include:

- Drop-in Pack
- Monthly Unlimited
- Quarterly Unlimited
- Annual Unlimited
- Student Monthly

Membership information includes:

- Plan
- Start date
- End date
- Membership status
- Class credits
- Remaining credits

Administrators can also monitor active and expiring memberships.

---

## 4. Waitlist Management

When a class reaches capacity, members can be placed on a waitlist.

The waitlist allows the studio to keep track of members who want to attend a full class.

This creates a more realistic booking workflow instead of simply rejecting every request once the class reaches capacity.

---

## 5. Attendance Tracking

The application provides attendance management for studio staff.

Administrators can view:

- Total check-ins
- Check-ins over recent days
- Top trainers by attended classes
- No-shows
- Class attendance information

This gives staff a basic operational view of how classes are being utilized.

---

## 6. Check-in Kiosk

FlexFit includes a dedicated **Check-in Kiosk** interface.

Staff can search for a member using:

- Email
- Phone number

The member can then be checked into an upcoming class.

This provides a simple front-desk workflow for handling in-person gym attendance.

---

## 7. Admin Dashboard

The admin dashboard provides an overview of the studio's current activity.

It includes metrics such as:

- Total members
- Active memberships
- Upcoming classes
- Revenue
- Check-ins
- Pending payments

The dashboard also displays class utilization and recent payment information.

For example, class utilization is calculated from:

```text
booked seats / class capacity