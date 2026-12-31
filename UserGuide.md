# Bakery Guard user guide

## Start your shift

Use the address supplied by your bakery. Before entering credentials, check the address and bakery logo. Each bakery has a separate sign-in and separate records.

### First sign-in

1. Enter the email or phone number assigned by the owner and your temporary password. The owner signs in with the email set up by the project administrator.
2. When prompted, enter a new password twice and choose **Save password**. Use at least six characters and choose a longer, unique password whenever possible.
3. Sign in again with the new password. Your role opens the appropriate dashboard automatically. There is no role picker, confirmation email or SMS code.
4. Check the business day, open orders and any pending tasks before recording activity.

**Phone login** accepts Ethiopian mobile numbers such as 0912345678 or 0712345678. For other countries, include + and the country code. Use the identifier chosen when your account was created.

### Where to find tools

Use the sidebar on desktop. On smaller screens, use the bottom navigation and **More**. The dashboard is also called Home. If a tool is missing, check the permissions matrix on the next page.

- **Owner** — Set up products, staff and supplies. Review business activity and correct eligible transactions.
- **Manager** — Check the approval queue, manage production and sales, reconcile reports and close the day.
- **Baker** — Review targets, record production and update custom orders.
- **Salesperson** — Check available units, record sales and take or complete customer orders.

### Use the calculator

Select the calculator icon at the top of any page. It stays open while you move between pages, so you can read prices and stock behind it.

- Tap the keys or type on a keyboard. **Enter** gives the answer and **Esc** closes it.
- Multiplication and division come before addition and subtraction, so 2 + 3 × 4 is 14.
- **200 + 10 %** adds ten percent of 200 and gives 220.
- Select the copy icon to copy the answer.

It works offline. It does not change any sale, order or record.

### Settings

Open **Settings** from the sidebar or **More**. Each group has its own heading.

| Section | What you can do | Who sees it |
| --- | --- | --- |
| Account | Add or remove your photo, check your role, log out | Everyone |
| Display and language | Choose Light, Dark or System, and English, Amharic or Afaan Oromoo | Everyone |
| Notifications | Switch alerts on or off on this device | Everyone |
| Team | Open Staff and Permissions | Owner, and people allowed to manage staff |
| Business | Change the business name and logo | Everyone can view. Changes need permission |
| Help | Report an issue | Everyone |

Light is the default. On shared devices, log out before handing over the device.

### Turn notifications on or off

1. Open **Settings → Notifications** and use the switch beside **Notifications on this device**.
2. While it is on, new alerts appear under the bell. For pop-ups when the app is in the background, select **Enable Notifications** and allow them in the browser. If the browser blocks them, allow notifications for this site in the browser settings.
3. While it is off, the bell is crossed out and no alerts appear. Alerts you missed do not come back when you switch it on again.

The choice is yours alone. It applies to your account on this device, so set it on each device you use. Work still arrives while alerts are off, so check the dashboard.

## Role permissions matrix

These are the starting settings. In **Permissions**, the owner selects **Yes** or **No** to switch any page or feature.

- **By role** changes everyone in that role.
- **By person** changes one employee. Their choice stays when the role setting changes. **Use role settings** removes it.
- **Page off** means the feature needs a page that is switched off. Switch the page on first.

Changes save immediately and the database enforces them. Refresh the employee’s screen if needed. The owner always has full access. Home and Settings stay available to everyone, and only the owner can open Permissions.

| Action | Owner | Manager | Baker | Salesperson |
| --- | :---: | :---: | :---: | :---: |
| View role dashboard, finished stock and Team chat | Yes | Yes | Yes | Yes |
| Record waste | Yes | Yes | Yes | Yes |
| Manage products, prices and production targets | Yes | Yes | No | No |
| View inventory and add materials | Yes | Yes | Yes | No |
| Edit or delete materials | Yes | Yes | No | No |
| Submit production batches | Yes | Yes | Yes | No |
| Approve or decline batches | Yes | Yes | No | No |
| Start orders and mark them ready | Yes | Yes | Yes | No |
| Take orders, collect payments and use checkout | Yes | Yes | No | Yes |
| Record expenses | Yes | Yes | No | Yes |
| View financial reports and petty cash ledger | Yes | Yes | No | No |
| Lock the current day | Yes | Yes | No | No |
| Reopen the current day | Yes | No | No | No |
| Post petty cash entries | Yes | No | No | No |
| Reverse direct sales or delete unused confirmed batches | Yes | No | No | No |
| Manage staff accounts or change the business logo | Yes | No | No | No |

### Create and manage staff

1. Open **Staff** and select the person-plus icon. Choose email or phone, then enter the staff member’s identifier, name, role and a unique temporary password.
2. Select **Create account**. Check the new entry and share the temporary password privately. It does not expire automatically. Have the employee complete the first sign-in immediately.
3. In Permissions, check what the person’s role allows. Use **By person** for an exception.
   Someone allowed to manage staff can add, rename or suspend bakers and salespeople only. Managers stay with the owner.
4. Use **Rename** for a display name correction. Use **Suspend** when access should stop and **Reactivate** when appropriate. Renaming does not change the login identifier.

## Set up products and supplies

### Choose access carefully

Grant only the tools each person needs. Pages control which screens open. Features control what the person can do there. Financials includes every sale and the petty cash ledger. Removing a page blocks that screen and its features. Shared data may still appear in authorized dashboards, reports and workflows.

### Make the bakery recognizable

In **Settings → Business**, the owner edits Business name and chooses **Save name**. Select **Upload logo** for the splash screen, sign-in and receipts. Choose a PNG, JPEG or WebP image up to 10 MB. Check the login page on a second device. The logo is public. Reset logo restores the default artwork. Personal profile photos are separate.

### Build the product menu

1. Use the category buttons above Products to filter by type and see counts. Choose **Add product**. Give each product a distinct name. Use separate names for different sizes sold at different prices.
2. Enter its selling price, category, unit and minimum stock. Add translated names where available. Save and check the price before producing a batch.
3. Select the camera on a product to add a photo. Center the item for the square crop. A minimum stock of zero disables the low-stock threshold.

A catalog entry sets up a product for production. It becomes available at Checkout when approved units are in stock. A price change in the catalog does not rewrite old batch records. While the day is closed, only the owner can change prices. Verify the displayed checkout price before taking payment.

### Enter supplies

In **Inventory**, add each ingredient or packaging item with its name, type, unit, unit cost and quantity on hand. Use consistent units. If flour is tracked in kilograms, enter 500 g as 0.5 kg.

Bakers can add items. Owners and managers can edit an existing item or delete it from the edit form. When replenishing, save the new total on hand. For example, 8 kg remaining plus 5 kg received gives 13 kg. If someone else edited the item, refresh and recalculate before saving.

### Plan production

In **Targets**, choose Today, Tomorrow or a date. Select a product, enter the quantity and save. Check the selected day before changing a target. Progress counts confirmed production, including units later sold or discarded.

## Batch approval

### Baker — record one run

1. Open **Production** and select the product. Products still short of today’s target come first. Use **+10**, **+50** or **Target** to fill the quantity quickly.
2. Open **Materials used** and enter the ingredients and packaging used for this run. Leave unused items blank. Materials are optional when the bakery does not track them.
3. Enter the number of finished units and select **Submit batch** once. Check recent submissions for the pending batch. Submit each run separately.

### Manager or owner — review the batch

1. Open **Dashboard → Approvals**. Compare the product, quantity and listed supplies with the baker’s actual output.
2. Choose **Approve** for a correct batch. The app deducts tracked materials and adds finished units together. Pending batches do not reserve materials.
3. Choose **Decline** for an incorrect batch and confirm. Tell the baker what needs correcting before they submit a replacement.
4. Only the owner can approve a batch they submitted themselves. Anyone else needs another reviewer, but can still decline their own batch.
5. If approval fails, check for insufficient supplies, another reviewer’s decision or a locked day. Refresh and check the batch before trying again.

### Salesperson — verify availability

Open **Stock** to see approved units still available. Open **Checkout** to sell them. Pending or declined units never increase the sellable balance. If another batch of the same product is pending, the existing approved balance remains available.

### Worked example

- A baker starts with 12 kg of flour and submits 40 rolls using 2 kg. While pending, flour remains at 12 kg and the 40 new rolls are unavailable.
- Approval leaves 10 kg of flour and adds 40 rolls to Stock. Selling 15 rolls and recording two damaged rolls leaves 23 available.
- Target progress stays at 40. The sale and waste do not deduct flour a second time.

## Sales, orders and waste

### Sell from the counter

1. Open **Checkout**. Beside each product the customer wants, select + to add one or − to take one away. You can also type the quantity in the box. It never goes above the units left in stock. Use the search box to find a product quickly.
2. Check the **Cart**. Select the bin to remove a product, or **Clear** to start again. On a phone, select the bar at the bottom to see the products in the cart.
3. Check the total, collect payment and select **Sell** once. Wait for the receipt before starting another sale.
4. Check the receipt. It lists every product, its quantity and one total. Owners and managers can check the seller’s name in Checkout history. If the last units sold at another till, refresh stock and correct the quantity before retrying.

The whole cart is sold together or not at all. If one product has just sold out or changed price, nothing is recorded and a message names that product. Correct the cart and select **Sell** again.

Each product is kept as its own line in Checkout history and in reports. Products sold together share a receipt number. The owner can reverse one product without cancelling the others.

Sales use the oldest available approved units first. The latest confirmed batch determines the selling price for that product. If the price is unexpected, pause and ask the manager to review it.

### Accept a custom order

1. In **Orders → New order**, enter customer details, product, quantity, delivery date, notes and any deposit. Confirm the total and remaining balance before saving.
2. The baker or manager opens the received order, starts work and marks it ready when finished.
3. At pickup, the salesperson verifies the customer and collects the outstanding balance before completing the ready order. Check its status before accepting a second payment.

Custom orders are made separately. Completion records the full sale without consuming retail stock. For an order worth 150 with a deposit of 40, collect 110 at pickup. Do not ring up another 150 sale at Checkout.

### Record waste

Open **Waste → Add waste**, select the finished product and enter the quantity. Choose Leftover, Spoilage, Damaged or Rejected, add a reason and submit. Check the history and remaining stock.

Waste removes approved units. A batch declined before approval never entered stock, so do not record it again as waste. The report’s estimated retail value of waste is separate from expenses.

## Reconcile and close the day

### Expenses and petty cash

- **Expenses** — Choose a category from the dropdown. Enter the amount and an optional description. Save and check History. Expenses do not generate sales receipts.
- **Financials** — Staff with Financials access can review sales, spending and the petty cash ledger. Only the owner can add or spend petty cash. Include a description for each entry.
- Record a cost once. Inventory purchases do not create expenses automatically. A petty cash outflow already counts as spending.

### Closing checklist

1. Review pending batches and ready orders before the business day ends. Compare the dashboard’s daily figures with receipts, deposits, balances collected and cash on hand.
2. Compare physical counts with Stock. Record missing waste and check product names, quantities and prices. Use the dashboard audit period controls to investigate differences.
3. For a mistaken direct sale, the owner can reverse it in the dashboard audit while that business day is open. Verify the restored stock. Only unused confirmed batches can be deleted by the owner. Escalate incorrect completed orders.
4. Choose **Lock day** on the dashboard. Confirm the closed status. New sales, expenses, waste and production changes are blocked for the closed day.
5. For a current-day correction, only the owner can choose **Unlock day**. Record the reason in the team handover, correct the entry, reconcile again and lock the day. Lock changes are logged.

### Export a report

You need access to **Financials**.

1. On the dashboard, find **Audit report** and select **Export report**. The same button is at the top of **Financials**.
2. Check the **From** and **To** dates. The number of records found appears below them.
3. Choose **Excel (CSV)** to download a file for Excel or Google Sheets, or **Print or save as PDF** to print. In the print window, choose **Save as PDF** to keep a file.

The report starts with totals, then lists every sale, confirmed batch, expense, petty cash payment and waste entry for those dates. Reversed sales are left out. It uses your chosen language. Some names appear as Staff unless you are the owner or can manage staff.

If you are offline or have unsent entries, a notice appears before you export. Reconnect first when you need final figures. The file contains private business figures, so share it carefully.

### Reading the figures

Deposits may be collected on a different day from the completed sale. Compare cash collected and sales revenue separately. The profit figure is a simple sales less recorded spending calculation. It does not calculate taxes, accruals or full cost of goods sold.

## Working offline

### Prepare the device online

1. Use a trusted, screen-locked device. Open the deployed HTTPS site, sign in, and visit each page you need on this device. Wait for its records to load.
2. Keep the same browser and account. The app saves previously viewed records in this browser. An unvisited page may lack data until you reconnect.
3. An offline banner means you are seeing saved data. Check physical stock before selling. Other tills may be working with different balances.

### Record work

New sales, waste, expenses, production batches, orders, chat messages, products, materials, target entries and petty cash entries can be queued. The pending count shows work awaiting confirmation. A queued sale reduces the local balance but does not produce a confirmed receipt. A cart waits as one entry and is sent as one sale.

Stay online for first sign-in, password changes, approvals, edits, deletions, reversals, order status changes, day locks, staff permissions, branding and reports sent to support. If the session expires, reconnect and sign in again.

### Reconnect and reconcile

1. Open the app online with the same account and keep it open. Sync retries automatically. Wait for the pending count to clear, then verify history.
2. If **Review required** appears, check the entry and server history. Another till may have used the stock, the price may have changed or the business day may be closed. Resolve the problem and choose **Retry sync**.
3. If the entry cannot be accepted, record its details, reconcile any payment with the manager and verify the history before choosing **Discard local entry**. This removes only the local copy. Other queued entries can then continue.

Never clear site data, uninstall the app or change devices while entries remain pending. The device holds the only copy until sync succeeds. Reconcile all tills before locking the day.

## Help and troubleshooting

### Keep the team informed

Use **Team chat** for shift notes, stock shortages and order updates. Keep passwords and customer payment details out of chat. Open the bell for alerts. If the bell is crossed out, alerts are off on this device. Switch them on in **Settings → Notifications**.

### If something goes wrong

- **Cannot sign in.** Check the bakery address, identifier and password. After changing a temporary password, use the new one. Ask the owner to check for suspension. For a lost password, contact the project administrator. Phone login does not receive reset links or SMS.
- **No approvals.** Check that the baker submitted the run, that it is still pending and that **Approve or decline batches** is on for the reviewer. Refresh the dashboard.
- **A new version is ready.** Finish what you are typing, then select **Update now**. The page reloads with the new version. Saved records, queued entries and the cart are kept.
- **Product missing at checkout.** Check for a pending or declined batch, zero balance, active search filter or a sale at another till. Creating a product alone does not create stock.
- **No alerts.** Open **Settings → Notifications**. Check the switch, then check that the browser allows notifications for this site.
- **Export report is missing or its buttons are grey.** The button needs Financials access. The download buttons need at least one record in the chosen dates.
- **Save failed or connection lost.** Check the pending count and follow Working offline. Verify server history before repeating a transaction.
- **Wrong date or locked day.** Check the displayed business day and ask the owner about the cutoff. Only the owner can reopen a locked day. Never change the device clock to bypass a lock.
- **Blank page after deployment.** Give the administrator the site address, time, browser and error text. They should check the build variables, route rewrites and deployment logs.

### Report a problem

Open **Settings → Help → Report Issue** while connected. Choose a type, explain the problem and select **Send report**. The server sends it directly to support with your display name, role and bakery information. Wait for confirmation. If sending fails, keep the message, wait a minute and retry or contact the owner. Never include passwords or private keys.
