console.log("File started");
const express = require("express");
const oracledb = require("oracledb");
const path = require("path");

const app = express();

app.use(express.json());
app.use(express.static(__dirname));

const dbConfig = {
  user: "PDBADMIN",
  password: "student",
  connectString: "localhost:1521/XEPDB1"
};

// 🔥 GET ALL MEDICINES
app.get("/medicines", async (req, res) => {
  let connection;

  try {
    connection = await oracledb.getConnection(dbConfig);

    const result = await connection.execute(
      `SELECT medicine_id, name, category, price, stock_quantity, expiry_date, location 
       FROM medicines`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).send("Database error");
  } finally {
    if (connection) await connection.close();
  }
});
// 🔥 ADD MEDICINE
app.post("/add-medicine", async (req, res) => {
  const { id, name, category, price, quantity, expiry, loc } = req.body;

  let connection;

  try {
    connection = await oracledb.getConnection(dbConfig);

    await connection.execute(
      `INSERT INTO medicines 
       (medicine_id, name, category, price, stock_quantity, expiry_date, location)
       VALUES (:id, :name, :category, :price, :quantity, TO_DATE(:expiry, 'YYYY-MM-DD'), :loc)`,
      { id, name, category, price, quantity, expiry, loc },
      { autoCommit: true }
    );

    res.send("Medicine added successfully!");

  } catch (err) {
    console.error(err);
    res.status(500).send("Error adding medicine");
  } finally {
    if (connection) await connection.close();
  }
});

// 🔥 ISSUE MEDICINE WITH STOCK CHECK
app.post("/issue", async (req, res) => {
  const { studentId, studentName, medicine_id, quantity } = req.body;
  let connection;

  try {
    connection = await oracledb.getConnection(dbConfig);

    const result = await connection.execute(
      `SELECT stock_quantity 
       FROM medicines 
       WHERE medicine_id = :medicine_id`,
      { medicine_id },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (result.rows.length === 0) {
      return res.status(404).send("Medicine not found");
    }

    const currentStock = result.rows[0].STOCK_QUANTITY;

    if (currentStock <= 0) {
      return res.status(400).send("Out of Stock!");
    }

    if (quantity > currentStock) {
      return res.status(400).send("Not enough stock available!");
    }

    await connection.execute(
      `INSERT INTO issue_medicine 
       (medicine_id, quantity, issue_date, student_id, student_name)
       VALUES (:medicine_id, :quantity, SYSDATE, :studentId, :studentName)`,
      { medicine_id, quantity, studentId, studentName },
      { autoCommit: false }
    );

    await connection.execute(
      `UPDATE medicines
       SET stock_quantity = stock_quantity - :quantity
       WHERE medicine_id = :medicine_id`,
      { medicine_id, quantity },
      { autoCommit: false }
    );

    await connection.commit();

    res.send("Medicine issued successfully!");

  } catch (err) {
    console.error(err);
    res.status(500).send("Error issuing medicine");
  } finally {
    if (connection) await connection.close();
  }
});
// 🔥 SALE MEDICINE
app.post("/sale", async (req, res) => {
  const { studentId, studentName, medicine_id, quantity } = req.body;
  let connection;

  try {
    connection = await oracledb.getConnection(dbConfig);

    // 1️⃣ Get medicine details
    const result = await connection.execute(
      `SELECT price, stock_quantity 
       FROM medicines 
       WHERE medicine_id = :medicine_id`,
      { medicine_id },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (result.rows.length === 0) {
      return res.status(404).send("Medicine not found");
    }

    const price = result.rows[0].PRICE;
    const stock = result.rows[0].STOCK_QUANTITY;

    if (stock <= 0) {
      return res.status(400).send("Out of Stock");
    }

    if (quantity > stock) {
      return res.status(400).send("Not enough stock");
    }

    const totalAmount = price * quantity;

    // 2️⃣ Insert into sales table
    await connection.execute(
      `INSERT INTO sales 
       (student_id, student_name, medicine_id, quantity, total_amount)
       VALUES (:studentId, :studentName, :medicine_id, :quantity, :totalAmount)`,
      { studentId, studentName, medicine_id, quantity, totalAmount },
      { autoCommit: false }
    );

    // 3️⃣ Reduce stock
    await connection.execute(
      `UPDATE medicines 
       SET stock_quantity = stock_quantity - :quantity
       WHERE medicine_id = :medicine_id`,
      { medicine_id, quantity },
      { autoCommit: false }
    );

    await connection.commit();

    res.json({ message: "Sale successful!", totalAmount });

  } catch (err) {
    console.error(err);
    res.status(500).send("Sale error");
  } finally {
    if (connection) await connection.close();
  }
});
// 🔥 GET MEDICINE BY ID (For Autofill)
app.get("/medicine/:id", async (req, res) => {
  const medicine_id = req.params.id;
  let connection;

  try {
    connection = await oracledb.getConnection(dbConfig);

    const result = await connection.execute(
      `SELECT name, price, stock_quantity 
       FROM medicines 
       WHERE medicine_id = :medicine_id`,
      { medicine_id },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (result.rows.length === 0) {
      return res.status(404).send("Medicine not found");
    }

    res.json(result.rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).send("Database error");
  } finally {
    if (connection) await connection.close();
  }
});
// 🔥 DELETE MEDICINE
app.delete("/medicine/:id", async (req, res) => {
  const id = Number(req.params.id);
  let connection;

  try {
    connection = await oracledb.getConnection(dbConfig);

    // 🔥 FORCE FAST EXECUTION
    await connection.execute(
      "DELETE FROM sales WHERE medicine_id = :1",
      [id],
      { autoCommit: true }
    );

    await connection.execute(
      "DELETE FROM issue_medicine WHERE medicine_id = :1",
      [id],
      { autoCommit: true }
    );

    const result = await connection.execute(
      "DELETE FROM medicines WHERE medicine_id = :1",
      [id],
      { autoCommit: true }
    );

    return res.status(200).json({ success: true });

  } catch (err) {
    return res.status(500).json({ success: false });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch {}
    }
  }
});

// 🔥 LOAD MEDICINES ON REPORT LOAD
app.get("/report", async (req, res) => {
  const { fromDate, toDate } = req.query;
  let connection;

  try {
    connection = await oracledb.getConnection(dbConfig);

    const result = await connection.execute(
      `
      SELECT 
        TXN_DATE,
        MEDICINE_NAME,
        QUANTITY,
        STUDENT_ID,
        STUDENT_NAME,
        TXN_TYPE
      FROM (

        SELECT 
          s.sale_date TXN_DATE,
          m.name MEDICINE_NAME,
          s.quantity QUANTITY,
          s.student_id STUDENT_ID,
          s.student_name STUDENT_NAME,
          'Sale' TXN_TYPE
        FROM sales s
        JOIN medicines m ON s.medicine_id = m.medicine_id
        WHERE TRUNC(s.sale_date) BETWEEN 
              TO_DATE(:fromDate,'YYYY-MM-DD')
          AND TO_DATE(:toDate,'YYYY-MM-DD')

        UNION ALL

        SELECT 
          i.issue_date TXN_DATE,
          m.name MEDICINE_NAME,
          i.quantity QUANTITY,
          i.student_id STUDENT_ID,
          i.student_name STUDENT_NAME,
          'Issued' TXN_TYPE
        FROM issue_medicine i
        JOIN medicines m ON i.medicine_id = m.medicine_id
        WHERE TRUNC(i.issue_date) BETWEEN 
              TO_DATE(:fromDate,'YYYY-MM-DD')
          AND TO_DATE(:toDate,'YYYY-MM-DD')

      )
      ORDER BY TXN_DATE
      `,
      { fromDate, toDate },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows);

  } catch (err) {
    console.error("REPORT ERROR:", err);
    res.status(500).send("Error fetching report");
  } finally {
    if (connection) await connection.close();
  }
});
// 🔥 GET STUDENT HISTORY
app.get("/student-history", async (req, res) => {
  const { studentId, studentName, fromDate, toDate } = req.query;
  let connection;

  try {
    connection = await oracledb.getConnection(dbConfig);

    const result = await connection.execute(
      `
      SELECT 
        TXN_DATE,
        MEDICINE_NAME,
        QUANTITY,
        PRICE,
        TOTAL,
        TYPE
      FROM (
        
        SELECT 
          i.issue_date TXN_DATE,
          m.name MEDICINE_NAME,
          i.quantity QUANTITY,
          m.price PRICE,
          (i.quantity * m.price) TOTAL,
          'Issued' TYPE
        FROM issue_medicine i
        JOIN medicines m ON i.medicine_id = m.medicine_id
        WHERE i.student_id = :studentId
        AND LOWER(i.student_name) = LOWER(:studentName)
        AND TRUNC(i.issue_date) BETWEEN 
              TO_DATE(:fromDate,'YYYY-MM-DD')
          AND TO_DATE(:toDate,'YYYY-MM-DD')

        UNION ALL

        SELECT 
          s.sale_date TXN_DATE,
          m.name MEDICINE_NAME,
          s.quantity QUANTITY,
          m.price PRICE,
          s.total_amount TOTAL,
          'Sale' TYPE
        FROM sales s
        JOIN medicines m ON s.medicine_id = m.medicine_id
        WHERE s.student_id = :studentId
        AND LOWER(s.student_name) = LOWER(:studentName)
        AND TRUNC(s.sale_date) BETWEEN 
              TO_DATE(:fromDate,'YYYY-MM-DD')
          AND TO_DATE(:toDate,'YYYY-MM-DD')

      )
      ORDER BY TXN_DATE
      `,
      { studentId, studentName, fromDate, toDate },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows);

  } catch (err) {
    console.error("ERROR:", err);
    res.status(500).send("Error fetching history");
  } finally {
    if (connection) await connection.close();
  }
});

// 🔥 GET ONE MEDICINE
app.get("/medicine/:id", async (req, res) => {
    const id = req.params.id;
    const connection = await oracledb.getConnection(dbConfig);

    const result = await connection.execute(
        "SELECT * FROM medicines WHERE medicine_id = :id",
        [id],
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows[0]);
    await connection.close();
});


// 🔥 UPDATE MEDICINE
app.put("/medicine/:id", async (req, res) => {
    const id = req.params.id;
    const { name, category, price, quantity, expiry } = req.body;

    const connection = await oracledb.getConnection(dbConfig);

    await connection.execute(
        `UPDATE medicines 
         SET name = :name,
             category = :category,
             price = :price,
             stock_quantity = :quantity,
             expiry_date = TO_DATE(:expiry,'YYYY-MM-DD')
         WHERE medicine_id = :id`,
        [name, category, price, quantity, expiry, id],
        { autoCommit: true }
    );

    res.send("Updated");
    await connection.close();
});

app.get("/dashboard-stats", async (req, res) => {
  let connection;

  try {
    connection = await oracledb.getConnection(dbConfig);

    const result = await connection.execute(
      `
      SELECT 
        COUNT(*) AS TOTAL,
        SUM(CASE WHEN STOCK_QUANTITY > 0 AND STOCK_QUANTITY < 10 THEN 1 ELSE 0 END) AS LOW_STOCK,
        SUM(CASE WHEN STOCK_QUANTITY = 0 THEN 1 ELSE 0 END) AS OUT_STOCK,
        SUM(CASE WHEN EXPIRY_DATE < SYSDATE THEN 1 ELSE 0 END) AS EXPIRED
      FROM MEDICINES
      `,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows[0]);

  } catch (err) {
    console.error(err);
    res.send("Error fetching stats");
  }
});

// GET ALL STAFF
// GET STAFF
// GET STAFF
app.get("/staff", async (req, res) => {
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);

    const result = await connection.execute(
      `SELECT * FROM STAFF`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    console.log("Staff Data:", result.rows); // 🔥 debug

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).send("Error");
  } finally {
    if (connection) await connection.close();
  }
});

// ADD STAFF
app.post("/add-staff", async (req, res) => {
  let connection;
  try {
    const { name, role, age } = req.body;

    connection = await oracledb.getConnection(dbConfig);

    await connection.execute(
      `INSERT INTO STAFF (NAME, ROLE, AGE, STATUS)
       VALUES (:name, :role, :age, 'Available')`,
      { name, role, age },
      { autoCommit: true }
    );

    res.send("Added");

  } catch (err) {
    console.error(err);
    res.status(500).send("Error");
  } finally {
    if (connection) await connection.close();
  }
});


// DELETE STAFF
app.delete("/staff/:id", async (req, res) => {
  let connection;
  try {
    const id = req.params.id;

    connection = await oracledb.getConnection(dbConfig);

    await connection.execute(
      `DELETE FROM STAFF WHERE ID = :1`,
      [id],
      { autoCommit: true }
    );

    res.send("Deleted");

  } catch (err) {
    console.error(err);
    res.status(500).send("Error");
  } finally {
    if (connection) await connection.close();
  }
});

// ================= FILTER STAFF BY STATUS =================
app.get("/staff-status/:status", async (req, res) => {
  let connection;
  try {
    // 🔥 FIX: normalize status (handles On%20Leave + cases)
    const status = decodeURIComponent(req.params.status).trim().toUpperCase();

    connection = await oracledb.getConnection(dbConfig);

    const result = await connection.execute(
      `SELECT * FROM STAFF WHERE TRIM(UPPER(STATUS)) = :status`,
      [status],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    res.json(result.rows);

  } catch (err) {
    console.error("Filter error:", err);
    res.status(500).send("Error");
  } finally {
    if (connection) await connection.close();
  }
}); 

app.get("/staff-stats", async (req, res) => {
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);

    const result = await connection.execute(`
      SELECT 
        COUNT(*) AS TOTAL,
        SUM(CASE WHEN TRIM(UPPER(STATUS)) = 'AVAILABLE' THEN 1 ELSE 0 END) AS AVAILABLE,
        SUM(CASE WHEN TRIM(UPPER(STATUS)) = 'ON LEAVE' THEN 1 ELSE 0 END) AS ON_LEAVE,
        0 AS ACTIVE
      FROM STAFF
    `, [], { outFormat: oracledb.OUT_FORMAT_OBJECT });

    res.json(result.rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).send("Error");
  } finally {
    if (connection) await connection.close();
  }
});

app.put("/staff-status/:id", async (req, res) => {
  let connection;
  try {
    const id = req.params.id;
    const { status } = req.body;

    connection = await oracledb.getConnection(dbConfig);

    await connection.execute(
      `UPDATE STAFF SET STATUS = :status WHERE ID = :id`,
      { status, id },
      { autoCommit: true }
    );

    res.send("Updated");

  } catch (err) {
    console.error("Update error:", err);
    res.status(500).send("Error");
  } finally {
    if (connection) await connection.close();
  }
});



// SALES DASHBOARD API
app.get("/sales-dashboard", async (req, res) => {
  let connection;

  try {
    connection = await oracledb.getConnection(dbConfig);

    // TODAY SALES (SUM)
    const todaySales = await connection.execute(`
      SELECT NVL(SUM(TOTAL_AMOUNT),0)
      FROM SALES
      WHERE TRUNC(SALE_DATE) = TRUNC(SYSDATE)
    `);

    // TODAY ISSUED (FIXED COLUMN NAME ✅)
    const issued = await connection.execute(`
      SELECT NVL(SUM(QUANTITY),0)
      FROM ISSUE_MEDICINE
      WHERE TRUNC(ISSUE_DATE) = TRUNC(SYSDATE)
    `);

    // WEEKLY SALES
    const weekly = await connection.execute(`
      SELECT NVL(SUM(TOTAL_AMOUNT),0)
      FROM SALES
      WHERE SALE_DATE >= TRUNC(SYSDATE) - 7
    `);

    // MONTHLY SALES
    const monthly = await connection.execute(`
      SELECT NVL(SUM(TOTAL_AMOUNT),0)
      FROM SALES
      WHERE TRUNC(SALE_DATE,'MM') = TRUNC(SYSDATE,'MM')
    `);

    res.json({
      todaySales: todaySales.rows[0][0],
      issued: issued.rows[0][0],
      weekly: weekly.rows[0][0],
      monthly: monthly.rows[0][0]
    });

  } catch (err) {
    console.error(err);
    res.send("Error");
  } finally {
    if (connection) await connection.close();
  }
});


// 🚀 START SERVER (MUST BE OUTSIDE ROUTES)
app.listen(3000, () => {
  console.log("Server running on port 3000");
});



