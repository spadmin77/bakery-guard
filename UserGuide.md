# Bakery operations

## Sign in

The project administrator creates the first owner in Supabase as described in ACCOUNT-SETUP.md. Sign in with your email and password.

Open Staff → Add staff. Enter the employee's name, email or phone number, role and a unique temporary password of at least 6 characters. Select Create account. Deliver the password privately. No registration email is sent.

Staff use Sign in with their chosen email or phone number and temporary password. Choose and confirm a different private password before accessing any bakery records. Sign in again with the new password. Never share it with the owner.

Sign out before sharing a device. Signing in and saving changes require a connection. If connectivity drops, refresh and verify the transaction before trying again.

## Role permissions matrix

Choose **Manager** in Staff → Add staff to delegate daily operations, financial reporting and day locking. Existing accounts keep their assigned roles.

| Action | Owner | Manager | Baker | Salesperson |
| --- | :---: | :---: | :---: | :---: |
| View role dashboard, finished stock and Daily Hub | Yes | Yes | Yes | Yes |
| Record waste | Yes | Yes | Yes | Yes |
| Manage products, prices and production targets | Yes | Yes | No | No |
| View inventory and add materials | Yes | Yes | Yes | No |
| Edit existing materials | Yes | Yes | No | No |
| Submit production batches | Yes | Yes | Yes | No |
| Approve or reject batches | Yes | If enabled | No | No |
| Start orders and mark them ready | Yes | Yes | Yes | No |
| Take orders, collect payments and use checkout | Yes | Yes | No | Yes |
| Record expenses | Yes | Yes | No | Yes |
| View financial reports and petty cash ledger | Yes | Yes | No | No |
| Lock or reopen the current day | Yes | Yes | No | No |
| Post petty cash entries | Yes | No | No | No |
| Reverse direct sales or delete unused confirmed batches | Yes | No | No | No |
| Manage staff accounts or change the business logo | Yes | No | No | No |

## Batch approval

In **Staff**, the owner can switch **Approve or decline batches** on or off for each manager. It starts on. Only an authorized manager or the owner can review a pending batch from **Dashboard → Approvals**.

When a baker submits a batch, the salesperson sees only previously approved units in Stock and Checkout. Approval adds the new units to available stock. Declining the batch leaves the available quantity unchanged. Advance orders for custom production use a separate menu.

## Finding your tools

Use the sidebar on desktop or the bottom navigation on narrow screens. More opens additional tools. Use the language control in the top bar to switch between English, Amharic and Afaan Oromoo. In Settings, use the camera beside your name to change your profile picture. Choose Light, Dark or System under Appearance.

Owners and managers can select the camera on a product in Products to add a photo. Put the product in the center of the picture for a square crop. Set Min stock to the quantity that should trigger a warning. Alerts appear when the remaining quantity falls below this number. Zero turns the alert off.

## Daily workflow

1. The owner or manager sets the menu, unit prices, production targets and raw materials. Confirm the configured currency and business day.
2. Bakers submit a separate batch for each run. The owner or manager reviews pending batches before sale. Target progress uses all confirmed output, even after some is sold or discarded.
3. Sales staff select a product and quantity. Check the price before submitting. Successful direct sales consume the oldest batches first at the latest confirmed batch price for that product. The receipt appears after confirmation.
4. Record damaged or expired goods in Waste. Waste reduces available stock. The report shows estimated lost retail value separately. It is not deducted again as an expense.
5. Custom orders use separately made goods. Record any deposit on booking. The baker starts production and marks the order ready. The cashier collects the outstanding balance and confirms completion once. Completed orders recognize full sales revenue without taking retail shelf stock. The cashier collection view attributes deposits to booking and balances to fulfillment.
6. Record each cost once. Petty cash outflows count as spending. Do not duplicate those amounts in Expenses. Profit displays are simple sales less recorded outflows. They do not calculate taxes, accruals or cost of goods sold.
7. The owner or manager checks receipts, cash and remaining stock before closing the day. A direct sale can be reversed on its open business day. The reversal restores the original batches. Owner reopening is logged. Escalate incorrect completed orders to the administrator.
8. Owners may rename, suspend or reactivate non-owner staff. The database checks active membership on each business request. A screen may show stale information until the next refresh.

## If a save fails

Check the warning banner and reconnect. Verify the transaction history before re-entering anything. For a direct sale or waste retry, keep the same form and tab. The retry ID is held in memory. Reloading or changing devices loses it.

## Acceptance checks

- Confirm two batches of 40 and 60. Sell 15. Progress must remain 100 with 85 on hand. Reverse once and confirm 100 on hand.
- Leave one unit. Submit from two cashiers simultaneously. Exactly one sale should succeed.
- Try an order worth 15 with 4 paid in advance. Collect 11 on delivery. Verify one sale of 15, no outstanding balance and no counter stock change.
- Confirm a closed day rejects new sales, expenses and waste. Test the clock at the configured cutoff.
- Confirm suspended staff lose access and a baker cannot approve a batch or view financial records.

## Supplies and finished stock

Use Inventory to enter supplies in their purchase units. Price is the cost per unit. Owners can correct or delete entries. Bakers can add supplies. The value shown covers all supplies, including items outside the current filter.

In Production select a product, expand Inventory and enter ingredient and packaging quantities for that batch. Leave unused supplies blank. This is optional for batches without tracked materials. The owner sees these amounts before approval. Approval posts the quantities once and adds finished units to Stock. Pending or rejected batches do not consume inventory. If supplies run short, replenish them and retry approval or reject and resubmit the corrected batch.

Stock shows confirmed saleable units. Sales and finished-product waste reduce those units. Reversing a counter sale restores units. None of these actions consumes ingredients again. Special orders remain separate from counter stock. Inventory purchases do not automatically create expenses.

## Business logo

The owner can open Settings → Business logo → Upload logo and choose a PNG, JPEG or WebP up to 10 MB. The logo is public and shared across devices. Changing a personal profile photo only affects that person. Reset logo restores the original bakery icon.
