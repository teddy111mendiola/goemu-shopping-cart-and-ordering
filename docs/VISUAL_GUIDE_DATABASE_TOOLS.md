# Visual Guide: Viewing Your Database

**For First-Time Users** 🚀

This guide shows you how to view and manage your PostgreSQL database using Docker Desktop and Prisma Studio.

---

## 📊 Table of Contents

1. [Docker Desktop - Container Management](#docker-desktop)
2. [Prisma Studio - Database Viewer (Recommended)](#prisma-studio)
3. [Command Line - Quick Checks](#command-line)
4. [Troubleshooting](#troubleshooting)

---

## 🐳 Docker Desktop - Container Management

Docker Desktop shows you running containers (like your PostgreSQL database).

### Step 1: Open Docker Desktop

**Windows:**
1. Press `Windows Key` and type "Docker Desktop"
2. Click on the Docker Desktop app
3. Wait for it to fully start (you'll see a green indicator at the bottom left)

**What you'll see:**
- Left sidebar with icons (Containers, Images, Volumes, etc.)
- Main panel showing container status

### Step 2: View Your PostgreSQL Container

**Navigate to Containers:**
1. Click on **"Containers"** in the left sidebar
2. You should see: **`goemu-postgres`** container
3. Status should show: 🟢 **RUNNING** (green)

**Container Information Displayed:**
```
Name:    goemu-postgres
Image:   postgres:15-alpine
Status:  Running
Port:    0.0.0.0:5432 -> 5432
```

### Step 3: Container Actions

**Click on your `goemu-postgres` container** to see details:

**Tabs Available:**

1. **Logs** 📝
   - Shows PostgreSQL server logs
   - Useful for debugging connection issues
   - Look for: `"database system is ready to accept connections"`

2. **Inspect** 🔍
   - Shows container configuration
   - Environment variables (POSTGRES_USER, POSTGRES_PASSWORD, etc.)
   - Network settings

3. **Exec** 💻
   - Opens a terminal inside the container
   - Advanced: Direct PostgreSQL command line access

4. **Stats** 📊
   - Shows CPU/Memory usage
   - Network I/O

### Step 4: Container Management Buttons

**Top Right Buttons:**

- ⏸️ **Pause** - Pause the container (temporary stop)
- ⏹️ **Stop** - Stop the container (keeps data)
- 🔄 **Restart** - Restart the container
- 🗑️ **Delete** - Remove container (⚠️ DELETES ALL DATA!)

---

## ⭐ Prisma Studio - Database Viewer (RECOMMENDED)

**Prisma Studio is the BEST way to view your database tables and data!**

It's a beautiful web-based GUI that shows:
- All your tables
- All your data
- Relationships between tables
- Lets you add/edit/delete records

### Step 1: Open Prisma Studio

**Open your terminal in the project folder:**

```bash
cd C:\Emutel\workspace\goemu
npx prisma studio
```

**What happens:**
1. Terminal shows: `Prisma Studio is up on http://localhost:5555`
2. Browser automatically opens to `http://localhost:5555`
3. You'll see a beautiful database viewer!

### Step 2: Prisma Studio Interface

**Left Sidebar - Your Tables:**
```
📊 GoEmu Database
├── 👤 User
├── 🔑 Session
├── 👥 Customer
├── 📦 Order
├── 📄 OrderItem
├── 📈 OrderStatusHistory
├── 🛠️ Service
├── 💳 Payment
├── 🌐 NBNQualification
└── 📦 Product
```

**Click any table to view its data!**

### Step 3: Viewing Table Data

**Example: Click on "User" table**

You'll see:
- **Columns:** id, email, passwordHash, firstName, lastName, role, createdAt, updatedAt
- **Rows:** All user records (empty for now)
- **Actions:** Add record, Edit, Delete

**Table View Features:**
- 🔍 **Search** - Search across all fields
- 🎨 **Filter** - Filter by column values
- ➕ **Add Record** - Create new record
- ✏️ **Edit** - Click any cell to edit
- 🗑️ **Delete** - Delete records

### Step 4: Viewing Relationships

**Click on "Customer" table:**
- You'll see fields like: `userId` (links to User table)
- Click the arrow icon next to `userId` to jump to the related User record
- Prisma Studio shows relationship connections visually!

### Step 5: Adding Test Data

**Let's add a test user:**

1. Click **"User"** table
2. Click **"Add record"** button (top right)
3. Fill in fields:
   ```
   email:        test@example.com
   passwordHash: (enter any text for now, we'll hash properly later)
   firstName:    Test
   lastName:     User
   role:         CUSTOMER
   ```
4. Click **"Save 1 change"**
5. Your first user is created! 🎉

### Step 6: Viewing Enums

**Click on any table with enum fields:**
- Example: Click "Order" table
- Look at the "status" field
- Click to edit, you'll see dropdown with all OrderStatus values:
  - SUBMITTED
  - QUALIFYING
  - QUALIFIED
  - ... (all 13 statuses)

**Prisma Studio automatically shows enum values as dropdowns!**

### Step 7: Closing Prisma Studio

**In the terminal:**
- Press `Ctrl+C` to stop Prisma Studio
- Browser tab will show disconnected

**To reopen:**
```bash
npx prisma studio
```

---

## 💻 Command Line - Quick Checks

For quick database checks without GUI:

### Check if Database is Running
```bash
docker ps --filter "name=goemu-postgres"
```
**Should show:** goemu-postgres container running

### List All Tables
```bash
docker exec goemu-postgres psql -U postgres -d goemu_shopping -c "\dt"
```
**Shows:** All 10 tables

### List All Enums
```bash
docker exec goemu-postgres psql -U postgres -d goemu_shopping -c "\dT"
```
**Shows:** All 5 enums

### Count Records in a Table
```bash
docker exec goemu-postgres psql -U postgres -d goemu_shopping -c "SELECT COUNT(*) FROM \"User\";"
```
**Shows:** Number of users in database

### View Table Structure
```bash
docker exec goemu-postgres psql -U postgres -d goemu_shopping -c "\d \"User\""
```
**Shows:** All columns, types, constraints for User table

---

## 🎯 Recommended Workflow

### For Daily Development:

1. **Start Day:**
   ```bash
   # Check if database is running
   docker ps

   # If not running, start it
   docker start goemu-postgres
   ```

2. **View/Edit Data:**
   ```bash
   # Open Prisma Studio
   npx prisma studio
   ```
   - Browse tables
   - Add test data
   - Verify relationships

3. **Check Logs (if issues):**
   - Open Docker Desktop
   - Click on `goemu-postgres` container
   - Click "Logs" tab
   - Look for errors

4. **End Day:**
   ```bash
   # Optional: Stop database to free resources
   docker stop goemu-postgres
   ```

---

## 🔧 Troubleshooting

### ❌ "Can't connect to database"

**Check 1: Is Docker Desktop running?**
- Open Docker Desktop
- Look for green indicator at bottom left
- If red, click it to start Docker

**Check 2: Is PostgreSQL container running?**
```bash
docker ps --filter "name=goemu-postgres"
```
- If empty, container is stopped
- Start it: `docker start goemu-postgres`

**Check 3: Is .env file correct?**
- Open: `C:\Emutel\workspace\goemu\.env`
- Should have:
  ```
  DATABASE_URL="postgresql://postgres:goemu_dev_password@localhost:5432/goemu_shopping"
  ```

### ❌ "Prisma Studio won't open"

**Check 1: Is port 5555 already in use?**
```bash
# Close any existing Prisma Studio
Ctrl+C in terminal

# Try opening again
npx prisma studio
```

**Check 2: Browser didn't open?**
- Manually open: http://localhost:5555

### ❌ "Docker Desktop shows container but can't access database"

**Check container logs:**
1. Open Docker Desktop
2. Click `goemu-postgres` container
3. Click "Logs" tab
4. Look for: `"database system is ready to accept connections"`
5. If you see errors, container may need restart:
   ```bash
   docker restart goemu-postgres
   ```

### ❌ "Tables are missing in Prisma Studio"

**Recreate schema:**
```bash
cd C:\Emutel\workspace\goemu
npx prisma db push
```

### ❌ "Can't delete container in Docker Desktop"

**Container must be stopped first:**
```bash
docker stop goemu-postgres
docker rm goemu-postgres
```

---

## 📚 Quick Reference Card

### Start Database
```bash
docker start goemu-postgres
```

### Stop Database
```bash
docker stop goemu-postgres
```

### View Database GUI
```bash
npx prisma studio
# Opens: http://localhost:5555
```

### Check Database Status
```bash
docker ps
```

### View Tables
```bash
docker exec goemu-postgres psql -U postgres -d goemu_shopping -c "\dt"
```

### View Database Logs
```bash
docker logs goemu-postgres
```

### Restart Database
```bash
docker restart goemu-postgres
```

---

## 🎨 Visual Tips

### Docker Desktop Layout
```
┌─────────────────────────────────────────────────────┐
│  Docker Desktop                              [- □ X] │
├─────────────────────────────────────────────────────┤
│ ☰ Menu                                              │
│                                                     │
│ Containers (1 running)                              │
│ ├─ 🟢 goemu-postgres          Running  5432:5432  │ ← Your database
│                                                     │
│ Images                                              │
│ Volumes                                             │
│ Dev Environments                                    │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### Prisma Studio Layout
```
┌─────────────────────────────────────────────────────┐
│  Prisma Studio                            http://... │
├──────────┬──────────────────────────────────────────┤
│ 📊 Models│  User Table                              │
│          │  ┌──────────────────────────────────┐   │
│ User     │  │ id  │ email │ firstName │ role  │   │
│ Session  │  ├─────┼───────┼───────────┼───────┤   │
│ Customer │  │ ... │ ...   │ ...       │ ...   │   │
│ Order    │  └──────────────────────────────────┘   │
│ ...      │                                          │
│          │  [+ Add record] [Search] [Filter]       │
└──────────┴──────────────────────────────────────────┘
```

---

## 🎯 Next Steps

Now that you know how to view your database:

1. ✅ Open Docker Desktop - See your container running
2. ✅ Open Prisma Studio - Browse your tables
3. ✅ Add some test data - Try creating a User record
4. ✅ Explore relationships - See how tables connect

**Ready to start building?** 🚀
- Next: Build Authentication System
- Then: Add real user data through your API

---

## 📞 Need Help?

**Common Questions:**

**Q: Which tool should I use?**
- **Prisma Studio** - For viewing/editing data (recommended!)
- **Docker Desktop** - For managing containers and logs

**Q: Can I use both at the same time?**
- Yes! Keep Docker Desktop open to monitor container health
- Open Prisma Studio to view/edit data

**Q: Will I lose data if I close Docker Desktop?**
- No! Data persists in the container
- Only deleted if you remove the container

**Q: Is there a better way to view PostgreSQL data?**
- Prisma Studio is the best for development
- Other options: pgAdmin, DBeaver, TablePlus (more complex)

---

**🎉 You're all set! Enjoy exploring your database!**
