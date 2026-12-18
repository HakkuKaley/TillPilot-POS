# TillPilot workflows

## Context data flow
~~~mermaid
flowchart LR
 A[Admin] -->|Employee access, catalog edits and returns| P((TillPilot))
 C[Cashier] -->|Cart, tender and repayments| P
 P -->|Receipts, change and net balances| C
 P -->|Reports and stock alerts| A
 P <-->|Store records| D[(Local database)]
~~~

## Checkout data flow
~~~mermaid
flowchart TD
 UI[Register] -->|Typed quantity or stepper| A1[Show stock less cart quantity]
 A1 -->|Cart, discount and VAT| V(Validate staff, unique lines, quantities and stock)
 V -->|Hold without reserving stock| H1[(Held order payload)]
 H1 -->|Resume| UI
 DB[(Staff and products)] --> V
 V --> T(Compute discount, VAT and change)
 T -->|Valid tender| W(Commit transaction)
 T -->|Invalid tender| UI
 W --> S[(Sales, billing, items and item_cost)]
 W --> I[(Products and holds)]
 W -->|Sale ID| R(Load receipt)
 S --> R
 R --> UI
~~~

## UML sequence
~~~mermaid
sequenceDiagram
 actor Cashier
 participant UI as React
 participant API as Express
 participant DB as Database
 Cashier->>UI: Complete sale
 UI->>API: POST checkout with UUID
 API->>DB: Begin and look up UUID
 alt Existing sale
 DB-->>API: Saved ID
 else New sale
 API->>DB: Validate and write sale, lines and stock
 DB-->>API: Commit or roll back
 end
 API-->>UI: Sale ID or error
 opt Successful sale
 UI->>API: POST receipt
 API-->>UI: Header and lines
 UI-->>Cashier: Printable receipt
 end
~~~

## Use cases
~~~mermaid
flowchart LR
 C[Cashier] --> B([Sign in and bill])
 C --> H([Hold and resume])
 C --> K([Customers and Khata])
 C --> V([View dashboard, sales and inventory])
 A[Admin] --> B
 A --> H
 A --> K
 A --> V
 A --> R([Return paid or Khata units])
 A --> P([Manage products, suppliers and purchases])
 A --> E([Record expenses and export reports])
 A --> S([Edit or deactivate staff and configure receipts])
 O[Local operator] --> D([Back up or restore to new database])
~~~


## Returns data flow
~~~mermaid
flowchart TD
 A[Admin] -->|Receipt and quantities| V(Validate available units and request ID)
 I[(Items, item_cost and previous returns)] --> V
 V --> C(Allocate net, VAT and cost)
 C --> K{Khata sale?}
 K -->|Yes| D(Offset balance then calculate payout)
 L[(Sales, billing and ledger)] --> D
 D --> T(Commit return)
 K -->|No| T
 T --> R[(Return lines and full refund markers)]
 T --> P[(Products)]
 T -->|Excess paid back| L
 R --> N(Net reports and receipt history)
~~~

## Employee access sequence
~~~mermaid
sequenceDiagram
 actor A as Admin
 participant UI as Employee dialog
 participant API as Express
 participant DB as Database
 A->>UI: Update role, PIN, name or status
 UI->>API: POST editEmployee
 API->>DB: Check active admin and target
 alt Self-demotion or self-deactivation
 API-->>UI: Reject change
 else Authorized change
 API->>DB: Update staff and staff_profile
 API->>API: Revoke affected sessions
 API-->>UI: Return updated list
 end
~~~

## UML return lifecycle
~~~mermaid
stateDiagram-v2
 [*] --> Sold
 Sold --> Partial: Some units returned
 Partial --> Partial: More units remain
 Partial --> Refunded: Last units returned
 Sold --> Refunded: All units returned
 Refunded --> [*]
~~~
