# AssetFlow --- Minimal Database Schema

## Purpose

This schema is intentionally reduced to the **minimum data model
required by the AssetFlow problem statement** for a hackathon
implementation.

It focuses only on the required workflows:

-   Organization setup
-   Employee/role management
-   Asset registration and lifecycle
-   Asset allocation and transfers
-   Shared resource booking
-   Maintenance approval workflow
-   Audit cycles
-   Notifications
-   Activity logs

Purchasing, invoicing, accounting, and other ERP features are
intentionally excluded.

------------------------------------------------------------------------

# 1. User

Stores employees and their system access.

### Fields

  Field          Type         Notes
  -------------- ------------ ---------------------------
  id             UUID         Primary key
  name           String       Employee name
  email          String       Unique
  password       String       Hashed password
  role           UserRole     Assigned by Admin
  status         UserStatus   Active / Inactive
  departmentId   UUID         Foreign key to Department
  createdAt      DateTime     Account creation time

### Rules

-   Signup always creates an `EMPLOYEE`.
-   Users cannot choose their own role during signup.
-   Admin can promote employees to `DEPARTMENT_HEAD` or `ASSET_MANAGER`.

------------------------------------------------------------------------

# 2. Department

Stores organizational departments and their hierarchy.

### Fields

  Field                Type         Notes
  -------------------- ------------ ----------------------------
  id                   UUID         Primary key
  name                 String       Department name
  parentDepartmentId   UUID?        Optional parent department
  headId               UUID?        Department Head
  status               UserStatus   Active / Inactive

### Relationships

-   One Department → many Users
-   One Department → many child Departments
-   One Department → optional Department Head

------------------------------------------------------------------------

# 3. AssetCategory

Stores asset categories such as Electronics, Furniture, and Vehicles.

### Fields

  Field   Type     Notes
  ------- -------- ---------------
  id      UUID     Primary key
  name    String   Category name

### Relationships

-   One Category → many Assets

------------------------------------------------------------------------

# 4. Asset

Stores physical assets and their lifecycle state.

### Fields

  -----------------------------------------------------------------------
  Field                   Type                    Notes
  ----------------------- ----------------------- -----------------------
  id                      UUID                    Primary key

  assetTag                String                  Unique tag such as
                                                  AF-0001

  name                    String                  Asset name

  categoryId              UUID                    Foreign key to
                                                  AssetCategory

  serialNumber            String?                 Serial number

  acquisitionDate         DateTime?               Acquisition date

  acquisitionCost         Decimal?                For reports/ranking
                                                  only

  condition               AssetCondition          Current condition

  location                String?                 Current location

  photo                   String?                 Photo reference

  documents               String?                 Document reference

  isBookable              Boolean                 Whether the asset is a
                                                  shared/bookable
                                                  resource

  status                  AssetStatus             Current lifecycle
                                                  status
  -----------------------------------------------------------------------

### Asset statuses

-   AVAILABLE
-   ALLOCATED
-   RESERVED
-   UNDER_MAINTENANCE
-   LOST
-   RETIRED
-   DISPOSED

### Relationships

-   Asset → one AssetCategory
-   Asset → many Allocations
-   Asset → many TransferRequests
-   Asset → many Bookings
-   Asset → many MaintenanceRequests
-   Asset → many AuditResults

------------------------------------------------------------------------

# 5. Allocation

Records asset allocation history.

### Fields

  Field                Type               Notes
  -------------------- ------------------ --------------------------------
  id                   UUID               Primary key
  assetId              UUID               Asset being allocated
  employeeId           UUID?              Employee receiving the asset
  departmentId         UUID?              Department receiving the asset
  allocatedAt          DateTime           Allocation time
  expectedReturnDate   DateTime?          Optional expected return
  returnedAt           DateTime?          Actual return
  status               AllocationStatus   Current allocation state
  checkInNotes         String?            Return condition notes

### Rules

-   An asset cannot have more than one active allocation.
-   Allocation can be to an employee or department.
-   Returned assets become available again.
-   Overdue allocations are surfaced in notifications/dashboard.

------------------------------------------------------------------------

# 6. TransferRequest

Handles transfer of an already allocated asset.

### Fields

  Field              Type             Notes
  ------------------ ---------------- --------------------------
  id                 UUID             Primary key
  assetId            UUID             Asset being transferred
  requestedById      UUID             User requesting transfer
  fromEmployeeId     UUID?            Current employee
  fromDepartmentId   UUID?            Current department
  toEmployeeId       UUID?            New employee
  toDepartmentId     UUID?            New department
  status             TransferStatus   Workflow state
  requestedAt        DateTime         Request time
  approvedById       UUID?            Approver

### Transfer statuses

-   REQUESTED
-   APPROVED
-   REJECTED
-   COMPLETED

### Rules

-   Transfer is required when an already allocated asset is requested by
    someone else.
-   Transfer must be approved by an Asset Manager or Department Head.
-   Approved transfer updates allocation history.

------------------------------------------------------------------------

# 7. Booking

Stores bookings for shared/bookable resources.

### Fields

  Field       Type            Notes
  ----------- --------------- ---------------------------
  id          UUID            Primary key
  assetId     UUID            Bookable asset/resource
  userId      UUID            Person making the booking
  startTime   DateTime        Booking start
  endTime     DateTime        Booking end
  status      BookingStatus   Booking state

### Booking statuses

-   UPCOMING
-   ONGOING
-   COMPLETED
-   CANCELLED

### Rules

-   Only assets marked `isBookable` can be booked.
-   Two bookings for the same resource cannot overlap.
-   A booking ending at 10:00 does not conflict with one starting at
    10:00.
-   Users can cancel/reschedule bookings.

------------------------------------------------------------------------

# 8. MaintenanceRequest

Stores repair requests and their approval workflow.

### Fields

  Field           Type                  Notes
  --------------- --------------------- ---------------------------
  id              UUID                  Primary key
  assetId         UUID                  Asset needing maintenance
  requestedById   UUID                  Employee raising request
  description     String                Problem description
  priority        MaintenancePriority   Request priority
  photo           String?               Issue photo reference
  status          MaintenanceStatus     Workflow state
  technicianId    UUID?                 Assigned technician/user
  createdAt       DateTime              Request time
  resolvedAt      DateTime?             Resolution time

### Maintenance statuses

-   PENDING
-   APPROVED
-   REJECTED
-   TECHNICIAN_ASSIGNED
-   IN_PROGRESS
-   RESOLVED

### Rules

-   Maintenance must be approved before repair work starts.
-   Approved maintenance changes the asset to `UNDER_MAINTENANCE`.
-   Resolved maintenance changes the asset back to `AVAILABLE`.
-   Maintenance history remains linked to the asset.

------------------------------------------------------------------------

# 9. AuditCycle

Represents one structured asset audit.

### Fields

  Field               Type          Notes
  ------------------- ------------- ---------------------------
  id                  UUID          Primary key
  scopeDepartmentId   UUID?         Optional department scope
  scopeLocation       String?       Optional location scope
  startDate           DateTime      Audit start
  endDate             DateTime      Audit end
  status              AuditStatus   Cycle state
  createdById         UUID          Admin/user creating cycle

### Rules

-   An audit cycle can have multiple auditors.
-   The cycle is closed after verification is complete.
-   Closed cycles are locked.

------------------------------------------------------------------------

# 10. AuditAssignment

Connects auditors to audit cycles.

### Fields

  Field          Type   Notes
  -------------- ------ ------------------
  id             UUID   Primary key
  auditCycleId   UUID   Audit cycle
  auditorId      UUID   Assigned auditor

### Relationship

``` text
AuditCycle * ─── * User
       through AuditAssignment
```

------------------------------------------------------------------------

# 11. AuditResult

Stores the result of checking an individual asset during an audit.

### Fields

  Field          Type                Notes
  -------------- ------------------- ------------------------
  id             UUID                Primary key
  auditCycleId   UUID                Audit cycle
  assetId        UUID                Asset checked
  auditorId      UUID                Auditor who checked it
  result         AuditResultStatus   Verification result
  notes          String?             Optional notes

### Audit results

-   VERIFIED
-   MISSING
-   DAMAGED

### Rules

-   Each asset checked during an audit receives a result.
-   Missing/damaged assets become discrepancies.
-   Confirmed missing assets can become `LOST` when the audit cycle
    closes.

------------------------------------------------------------------------

# 12. Notification

Stores notifications shown to users.

### Fields

  Field       Type       Notes
  ----------- ---------- ------------------------
  id          UUID       Primary key
  userId      UUID       Notification recipient
  message     String     Notification message
  isRead      Boolean    Read/unread
  createdAt   DateTime   Notification time

### Examples

-   Asset Assigned
-   Maintenance Approved/Rejected
-   Booking Confirmed/Cancelled
-   Booking Reminder
-   Transfer Approved
-   Overdue Return
-   Audit Discrepancy

------------------------------------------------------------------------

# 13. ActivityLog

Stores important user actions.

### Fields

  Field        Type       Notes
  ------------ ---------- -------------------------------
  id           UUID       Primary key
  userId       UUID       User who performed the action
  action       String     Action performed
  entityType   String     Affected entity
  entityId     UUID       Affected record
  createdAt    DateTime   Action time

### Purpose

Provides the required:

> who did what, when

audit trail.

------------------------------------------------------------------------

# Enums

## UserRole

-   ADMIN
-   ASSET_MANAGER
-   DEPARTMENT_HEAD
-   EMPLOYEE

## UserStatus

-   ACTIVE
-   INACTIVE

## AssetStatus

-   AVAILABLE
-   ALLOCATED
-   RESERVED
-   UNDER_MAINTENANCE
-   LOST
-   RETIRED
-   DISPOSED

## AssetCondition

-   GOOD
-   FAIR
-   DAMAGED

## AllocationStatus

-   ACTIVE
-   RETURNED
-   OVERDUE

## TransferStatus

-   REQUESTED
-   APPROVED
-   REJECTED
-   COMPLETED

## BookingStatus

-   UPCOMING
-   ONGOING
-   COMPLETED
-   CANCELLED

## MaintenancePriority

-   LOW
-   MEDIUM
-   HIGH

## MaintenanceStatus

-   PENDING
-   APPROVED
-   REJECTED
-   TECHNICIAN_ASSIGNED
-   IN_PROGRESS
-   RESOLVED

## AuditStatus

-   OPEN
-   CLOSED

## AuditResultStatus

-   VERIFIED
-   MISSING
-   DAMAGED

------------------------------------------------------------------------

# Core Relationships

``` text
Department
    │
    ├── User
    └── Child Departments

AssetCategory
    │
    └── Asset
          │
          ├── Allocation
          ├── TransferRequest
          ├── Booking
          ├── MaintenanceRequest
          └── AuditResult

AuditCycle
    │
    ├── AuditAssignment ── User
    └── AuditResult ─────── Asset

User
    ├── Allocation
    ├── TransferRequest
    ├── Booking
    ├── MaintenanceRequest
    ├── Notification
    └── ActivityLog
```

------------------------------------------------------------------------

# Indexes --- Minimal Hackathon Set

Only add indexes for the most obvious lookup paths.

``` text
User
- email

Asset
- assetTag
- serialNumber
- categoryId
- status

Allocation
- assetId
- employeeId

Booking
- assetId

MaintenanceRequest
- assetId

Notification
- userId
```

Do **not** add indexes everywhere during the initial build. Optimize
only if actual queries require it.

------------------------------------------------------------------------

# Deliberately Excluded

The following are outside the required AssetFlow scope and should not be
added to the initial hackathon schema:

-   Purchasing
-   Vendors
-   Invoices
-   Payments
-   Accounting
-   Depreciation/accounting modules
-   Inventory procurement
-   Complex permissions/permission tables
-   Separate resource system
-   Advanced attachment/document tables
-   Advanced reporting tables

The problem statement explicitly says AssetFlow should not touch
purchasing, invoicing, or accounting concerns.
