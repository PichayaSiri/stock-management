import "dotenv/config";
import { db } from "./index";
import { roles, employees } from "./schema";
import bcrypt from "bcryptjs";

async function main() {
  console.log("Seeding database...");

  // Insert roles
  const roleNames = ["admin", "manager", "stock_officer", "driver"];
  for (const roleName of roleNames) {
    await db
      .insert(roles)
      .values({
        name: roleName,
        description: `Role for ${roleName}`,
      })
      .onConflictDoNothing();
  }

  // Get admin role id
  const adminRole = await db.query.roles.findFirst({
    where: (roles, { eq }) => eq(roles.name, "admin"),
  });

  if (adminRole) {
    // Insert initial admin user
    const passwordHash = await bcrypt.hash("admin1234", 10);
    await db
      .insert(employees)
      .values({
        username: "admin",
        passwordHash,
        firstName: "System",
        lastName: "Admin",
        roleId: adminRole.id,
      })
      .onConflictDoNothing();
    console.log("Admin user created (username: admin, password: admin1234)");
  }

  console.log("Seeding finished.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seeding failed", err);
  process.exit(1);
});
