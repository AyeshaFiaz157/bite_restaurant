/* Quick Bite Restaurant
   Online ordering with live subtotal and order review */


/* ===== DATA ===== */

// Menu stored as an object: category name is the key and its value is an array of options
const foodMenu = {
    Burger: [
        { item: "Zinger", rate: 450 },
        { item: "Beef", rate: 550 },
        { item: "Chicken", rate: 350 },
        { item: "None", rate: 0 }
    ],
    Pizza: [
        { item: "Small", rate: 600 },
        { item: "Medium", rate: 950 },
        { item: "Large", rate: 1400 },
        { item: "None", rate: 0 }
    ],
    Fries: [
        { item: "Regular", rate: 150 },
        { item: "Loaded", rate: 350 },
        { item: "Cheese", rate: 300 },
        { item: "None", rate: 0 }
    ],
    Beverage: [
        { item: "Pepsi", rate: 100 },
        { item: "Juice", rate: 200 },
        { item: "Shake", rate: 300 },
        { item: "None", rate: 0 }
    ],
    Dessert: [
        { item: "Ice Cream", rate: 250 },
        { item: "Brownie", rate: 300 },
        { item: "Cake", rate: 350 },
        { item: "None", rate: 0 }
    ],
    Sauce: [
        { item: "Garlic", rate: 50 },
        { item: "Mayo", rate: 40 },
        { item: "BBQ", rate: 60 },
        { item: "None", rate: 0 }
    ]
};

// All billing rules in one place so any rule can be changed easily
const billRules = {
    deliveryFee: 200,       // extra charge for Home Delivery
    minMeals: 1,
    maxMeals: 10,
    discountSlabs: [        // keep the highest limit first
        { from: 4000, percent: 15 },
        { from: 2000, percent: 10 }
    ]
};

// Expected time in minutes for each order type (shown after confirmation)
const readyTime = {
    "Dine In": 20,
    "Takeaway": 15,
    "Home Delivery": 45
};


/* ===== ELEMENTS ===== */

function byId(id) {
    return document.getElementById(id);
}

const detailsForm = byId("detailsForm");
const nameBox = byId("customerName");
const phoneBox = byId("phoneNo");
const typeBox = byId("orderType");
const addressGroup = byId("addressGroup");
const addressBox = byId("address");
const customerStrip = byId("customerStrip");
const stripInfo = byId("stripInfo");

const orderLayout = byId("orderLayout");
const menuGrid = byId("menuGrid");
const trayList = byId("trayList");
const mealQty = byId("mealQty");
const subtotalText = byId("subtotalText");
const offerNote = byId("offerNote");
const orderMsg = byId("orderMsg");

const reviewModal = byId("reviewModal");
const receiptBody = byId("receiptBody");
const modifyBtn = byId("modifyBtn");
const confirmBtn = byId("confirmBtn");
const newOrderBtn = byId("newOrderBtn");

let isConfirmed = false;


/* ===== SMALL HELPERS ===== */

// 4100 becomes "4,100"
function money(value) {
    return value.toLocaleString("en");
}

// Date object to time like "7:05 PM"
function clockTime(date) {
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const period = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    if (hours === 0) {
        hours = 12;
    }
    return hours + ":" + minutes + " " + period;
}

// Marks a field as wrong or right and writes the message under it
function showFieldState(field, msgId, text) {
    byId(msgId).textContent = text;
    field.classList.toggle("wrong", text !== "");
    field.classList.toggle("right", text === "");
}

function clearFieldState(field, msgId) {
    byId(msgId).textContent = "";
    field.classList.remove("wrong");
    field.classList.remove("right");
}


/* ===== PART A: CUSTOMER DETAILS ===== */

function checkName() {
    const value = nameBox.value.trim();

    if (value === "") {
        showFieldState(nameBox, "nameMsg", "Customer name is required.");
        return false;
    }
    if (!/^[A-Za-z ]+$/.test(value)) {
        showFieldState(nameBox, "nameMsg", "Use letters and spaces only.");
        return false;
    }
    if (value.length < 3) {
        showFieldState(nameBox, "nameMsg", "Name must be at least 3 letters long.");
        return false;
    }
    showFieldState(nameBox, "nameMsg", "");
    return true;
}

function checkPhone() {
    const value = phoneBox.value.trim();

    if (value === "") {
        showFieldState(phoneBox, "phoneMsg", "Contact number is required.");
        return false;
    }
    if (!/^03[0-9]{9}$/.test(value)) {
        showFieldState(phoneBox, "phoneMsg", "Enter 11 digits starting with 03.");
        return false;
    }
    showFieldState(phoneBox, "phoneMsg", "");
    return true;
}

function checkType() {
    if (typeBox.value === "") {
        showFieldState(typeBox, "typeMsg", "Please choose an order type.");
        return false;
    }
    showFieldState(typeBox, "typeMsg", "");
    return true;
}

// Address is checked only when Home Delivery is chosen
function checkAddress() {
    if (typeBox.value !== "Home Delivery") {
        return true;
    }
    if (addressBox.value.trim().length < 10) {
        showFieldState(addressBox, "addressMsg", "Please write a complete delivery address.");
        return false;
    }
    showFieldState(addressBox, "addressMsg", "");
    return true;
}

// Runs every check so all errors appear together
function detailsAreValid() {
    const results = [checkName(), checkPhone(), checkType(), checkAddress()];
    return !results.includes(false);
}

function getCustomer() {
    return {
        name: nameBox.value.trim(),
        phone: phoneBox.value.trim(),
        type: typeBox.value,
        address: addressBox.value.trim()
    };
}

// Shows a short line with the saved details in place of the form
function fillCustomerStrip() {
    const c = getCustomer();
    stripInfo.innerHTML = "";

    const parts = [
        ["Name", c.name],
        ["Contact", c.phone],
        ["Order Type", c.type]
    ];

    for (const [label, value] of parts) {
        const span = document.createElement("span");
        const bold = document.createElement("b");
        bold.textContent = label + ": ";
        span.appendChild(bold);
        span.appendChild(document.createTextNode(value));
        stripInfo.appendChild(span);
    }
}

detailsForm.addEventListener("submit", function (e) {
    e.preventDefault();

    if (!detailsAreValid()) {
        return;
    }

    fillCustomerStrip();
    detailsForm.classList.add("hidden");
    customerStrip.classList.remove("hidden");
    orderLayout.classList.remove("hidden");
    refreshTray();
    orderLayout.scrollIntoView({ behavior: "smooth" });
});

byId("editDetailsBtn").addEventListener("click", function () {
    customerStrip.classList.add("hidden");
    detailsForm.classList.remove("hidden");
    nameBox.focus();
});

// Address field appears only for Home Delivery
typeBox.addEventListener("change", function () {
    checkType();
    if (typeBox.value === "Home Delivery") {
        addressGroup.classList.remove("hidden");
    } else {
        addressGroup.classList.add("hidden");
        clearFieldState(addressBox, "addressMsg");
    }
    refreshTray();   // offer note mentions the delivery fee
});

// Check each field when the user leaves it
nameBox.addEventListener("blur", checkName);
phoneBox.addEventListener("blur", checkPhone);
addressBox.addEventListener("blur", checkAddress);

// Remove letters from the contact box while typing
phoneBox.addEventListener("input", function () {
    phoneBox.value = phoneBox.value.replace(/\D/g, "");
});


/* ===== PART B: MENU AND LIVE SUBTOTAL ===== */

function drawMenu() {
    menuGrid.innerHTML = "";

    for (const category in foodMenu) {
        const card = document.createElement("div");
        card.className = "categoryCard";

        const heading = document.createElement("h4");
        heading.textContent = category;
        card.appendChild(heading);

        const list = document.createElement("div");
        list.className = "optionList";

        foodMenu[category].forEach(function (option, index) {
            const tile = document.createElement("label");
            tile.className = "optionTile";

            const radio = document.createElement("input");
            radio.type = "radio";
            radio.name = category;          // one group per category
            radio.value = index;
            radio.checked = option.item === "None";

            const nameSpan = document.createElement("span");
            nameSpan.className = "itemName";
            nameSpan.textContent = option.item;

            const rateSpan = document.createElement("span");
            rateSpan.className = "itemRate";
            rateSpan.textContent = "Rs. " + money(option.rate);

            tile.appendChild(radio);
            tile.appendChild(nameSpan);
            tile.appendChild(rateSpan);
            list.appendChild(tile);
        });

        card.appendChild(list);
        menuGrid.appendChild(card);
    }

    markPickedTiles();
}

// Highlights the tile whose radio is checked
function markPickedTiles() {
    const tiles = menuGrid.querySelectorAll(".optionTile");
    tiles.forEach(function (tile) {
        const radio = tile.querySelector("input");
        tile.classList.toggle("picked", radio.checked);
    });
}

// Returns the chosen option of every category
function getChoices() {
    const choices = [];

    for (const category in foodMenu) {
        const checked = menuGrid.querySelector('input[name="' + category + '"]:checked');
        const option = foodMenu[category][Number(checked.value)];
        choices.push({ category: category, item: option.item, rate: option.rate });
    }
    return choices;
}

// Returns the meal count, or 0 when it is outside the allowed range
function getMeals() {
    const meals = Number(mealQty.value);

    if (mealQty.value === "" || !Number.isInteger(meals)) {
        return 0;
    }
    if (meals < billRules.minMeals || meals > billRules.maxMeals) {
        return 0;
    }
    return meals;
}

// Price of one meal (sum of all chosen items)
function onePlatePrice(choices) {
    let sum = 0;
    for (let i = 0; i < choices.length; i++) {
        sum = sum + choices[i].rate;
    }
    return sum;
}

// Message telling the customer how close they are to the next discount
function offerText(subtotal) {
    const slabs = billRules.discountSlabs;

    if (subtotal === 0) {
        return "Spend Rs. " + money(slabs[slabs.length - 1].from) + " or more to get a discount.";
    }

    // walk from the smallest slab upward to find the next one not reached yet
    for (let i = slabs.length - 1; i >= 0; i--) {
        if (subtotal < slabs[i].from) {
            const gap = slabs[i].from - subtotal;
            return "Add Rs. " + money(gap) + " more to get " + slabs[i].percent + "% off.";
        }
    }
    return "Great! You are getting the highest discount of " + slabs[0].percent + "%.";
}

function refreshTray() {
    const choices = getChoices();
    const meals = getMeals();

    // list of chosen items
    trayList.innerHTML = "";
    let added = 0;

    for (const c of choices) {
        if (c.item === "None") {
            continue;
        }
        const li = document.createElement("li");
        const left = document.createElement("span");
        const right = document.createElement("span");
        left.textContent = c.category + ": " + c.item;
        right.textContent = money(c.rate);
        li.appendChild(left);
        li.appendChild(right);
        trayList.appendChild(li);
        added++;
    }

    if (added === 0) {
        const li = document.createElement("li");
        li.className = "empty";
        li.textContent = "Nothing selected yet";
        trayList.appendChild(li);
    }

    // meal count check
    if (meals === 0) {
        showFieldState(mealQty, "mealMsg",
            "Meals must be from " + billRules.minMeals + " to " + billRules.maxMeals + ".");
        subtotalText.textContent = "Rs. 0";
        offerNote.textContent = "Enter a valid number of meals.";
        return;
    }
    clearFieldState(mealQty, "mealMsg");

    const subtotal = onePlatePrice(choices) * meals;
    subtotalText.textContent = "Rs. " + money(subtotal);

    let note = offerText(subtotal);
    if (typeBox.value === "Home Delivery") {
        note += " Delivery fee of Rs. " + billRules.deliveryFee + " applies.";
    }
    offerNote.textContent = note;
}

// One listener on the grid handles every radio button (event delegation)
menuGrid.addEventListener("change", function () {
    orderMsg.textContent = "";
    markPickedTiles();
    refreshTray();
});

mealQty.addEventListener("input", refreshTray);

byId("resetBtn").addEventListener("click", function () {
    drawMenu();
    mealQty.value = billRules.minMeals;
    orderMsg.textContent = "";
    refreshTray();
});


/* ===== PART C: BILL CALCULATION ===== */

function discountPercent(subtotal) {
    const slabs = billRules.discountSlabs;

    for (let i = 0; i < slabs.length; i++) {
        if (subtotal >= slabs[i].from) {
            return slabs[i].percent;
        }
    }
    return 0;   // below every slab
}

function deliveryCharge(orderType) {
    if (orderType === "Home Delivery") {
        return billRules.deliveryFee;
    }
    return 0;   // Dine In and Takeaway
}

function makeBill(choices, meals, orderType) {
    const subtotal = onePlatePrice(choices) * meals;
    const percent = discountPercent(subtotal);
    const discount = Math.round((subtotal * percent) / 100);
    const delivery = deliveryCharge(orderType);

    return {
        subtotal: subtotal,
        percent: percent,
        discount: discount,
        delivery: delivery,
        total: subtotal - discount + delivery
    };
}

byId("placeOrderBtn").addEventListener("click", function () {
    // details may have been edited, so check them again
    if (!detailsAreValid()) {
        detailsForm.classList.remove("hidden");
        customerStrip.classList.add("hidden");
        orderMsg.textContent = "Customer details are not valid. Please fix them above.";
        byId("detailsPanel").scrollIntoView({ behavior: "smooth" });
        return;
    }

    const meals = getMeals();
    if (meals === 0) {
        orderMsg.textContent = "Please enter a valid number of meals.";
        mealQty.focus();
        return;
    }

    const choices = getChoices();
    const nothingChosen = choices.every(function (c) {
        return c.item === "None";
    });

    if (nothingChosen) {
        orderMsg.textContent = "None is selected in every category. Pick at least one item to place the order.";
        return;
    }

    orderMsg.textContent = "";

    // keep the strip in sync if details were edited
    fillCustomerStrip();
    detailsForm.classList.add("hidden");
    customerStrip.classList.remove("hidden");

    const customer = getCustomer();
    const bill = makeBill(choices, meals, customer.type);
    openReview(customer, meals, choices, bill);
});


/* ===== PART D: ORDER REVIEW MODAL ===== */

function makeRow(cells, rowClass) {
    const tr = document.createElement("tr");
    if (rowClass) {
        tr.className = rowClass;
    }
    for (const cell of cells) {
        const td = document.createElement("td");
        td.textContent = cell.text;
        if (cell.cls) {
            td.className = cell.cls;
        }
        if (cell.span) {
            td.colSpan = cell.span;
        }
        tr.appendChild(td);
    }
    return tr;
}

function openReview(customer, meals, choices, bill) {
    receiptBody.innerHTML = "";

    // date and time line
    const meta = document.createElement("div");
    meta.className = "receiptMeta";
    const now = new Date();
    const dateSpan = document.createElement("span");
    const timeSpan = document.createElement("span");
    dateSpan.textContent = now.toDateString();
    timeSpan.textContent = clockTime(now);
    meta.appendChild(dateSpan);
    meta.appendChild(timeSpan);
    receiptBody.appendChild(meta);

    // customer table
    const infoTable = document.createElement("table");
    infoTable.className = "infoTable";

    const infoRows = [
        ["Customer", customer.name],
        ["Contact", customer.phone],
        ["Order Type", customer.type],
        ["Meals", String(meals)]
    ];
    if (customer.type === "Home Delivery") {
        infoRows.push(["Address", customer.address]);
    }

    for (const [key, value] of infoRows) {
        infoTable.appendChild(makeRow([
            { text: key, cls: "key" },
            { text: value }
        ]));
    }
    receiptBody.appendChild(infoTable);

    // items table
    const itemTable = document.createElement("table");
    itemTable.className = "itemTable";

    const thead = document.createElement("thead");
    const headTr = document.createElement("tr");
    const titles = ["#", "Category", "Selected Item", "Unit Price", "Total Price"];
    titles.forEach(function (title, i) {
        const th = document.createElement("th");
        th.textContent = title;
        if (i > 2) {
            th.className = "amount";
        }
        headTr.appendChild(th);
    });
    thead.appendChild(headTr);
    itemTable.appendChild(thead);

    const tbody = document.createElement("tbody");
    let serial = 1;
    for (const c of choices) {
        if (c.item === "None") {
            continue;
        }
        tbody.appendChild(makeRow([
            { text: serial },
            { text: c.category },
            { text: c.item },
            { text: money(c.rate), cls: "amount" },
            { text: money(c.rate * meals), cls: "amount" }
        ]));
        serial++;
    }
    itemTable.appendChild(tbody);

    // totals
    const tfoot = document.createElement("tfoot");
    tfoot.appendChild(makeRow([
        { text: "Subtotal", span: 4 },
        { text: money(bill.subtotal), cls: "amount" }
    ], "first"));
    tfoot.appendChild(makeRow([
        { text: "Discount (" + bill.percent + "%)", span: 4 },
        { text: money(bill.discount), cls: "amount" }
    ], "saving"));
    tfoot.appendChild(makeRow([
        { text: "Delivery Charges", span: 4 },
        { text: money(bill.delivery), cls: "amount" }
    ]));
    tfoot.appendChild(makeRow([
        { text: "Final Payable Amount", span: 4 },
        { text: "Rs. " + money(bill.total), cls: "amount" }
    ], "payable"));
    itemTable.appendChild(tfoot);

    receiptBody.appendChild(itemTable);

    // buttons back to their first state
    isConfirmed = false;
    byId("receiptTitle").textContent = "Order Summary";
    modifyBtn.classList.remove("hidden");
    confirmBtn.classList.remove("hidden");
    newOrderBtn.classList.add("hidden");

    reviewModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    confirmBtn.focus();
}

function hideReview() {
    reviewModal.classList.add("hidden");
    document.body.style.overflow = "";
}

// Modify closes the modal and keeps every selection as it was
modifyBtn.addEventListener("click", function () {
    hideReview();
    byId("orderLayout").scrollIntoView({ behavior: "smooth" });
});

confirmBtn.addEventListener("click", function () {
    const customer = getCustomer();
    const orderNo = "QB" + Math.floor(1000 + Math.random() * 9000);
    const minutes = readyTime[customer.type];

    let line;
    if (customer.type === "Home Delivery") {
        line = "Your food will reach you in about " + minutes + " minutes.";
    } else if (customer.type === "Takeaway") {
        line = "Your order will be ready for pickup in about " + minutes + " minutes.";
    } else {
        line = "Your meal will be served at your table in about " + minutes + " minutes.";
    }

    const box = document.createElement("div");
    box.className = "doneBox";

    const title = document.createElement("strong");
    title.textContent = "Order confirmed! Thank you, " + customer.name + ".";
    box.appendChild(title);
    box.appendChild(document.createElement("br"));
    box.appendChild(document.createTextNode("Order number: " + orderNo));
    box.appendChild(document.createElement("br"));
    box.appendChild(document.createTextNode(line));

    receiptBody.appendChild(box);
    box.scrollIntoView({ behavior: "smooth" });

    isConfirmed = true;
    byId("receiptTitle").textContent = "Order Confirmed";
    modifyBtn.classList.add("hidden");
    confirmBtn.classList.add("hidden");
    newOrderBtn.classList.remove("hidden");
});

// Clears everything after a confirmed order
function freshStart() {
    hideReview();
    detailsForm.reset();
    [nameBox, phoneBox, typeBox, addressBox].forEach(function (field) {
        field.classList.remove("wrong");
        field.classList.remove("right");
    });
    addressGroup.classList.add("hidden");
    detailsForm.classList.remove("hidden");
    customerStrip.classList.add("hidden");
    orderLayout.classList.add("hidden");

    drawMenu();
    mealQty.value = billRules.minMeals;
    orderMsg.textContent = "";
    refreshTray();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

newOrderBtn.addEventListener("click", freshStart);

function closeReview() {
    if (isConfirmed) {
        freshStart();
    } else {
        hideReview();
    }
}

byId("crossBtn").addEventListener("click", closeReview);

reviewModal.addEventListener("click", function (e) {
    if (e.target === reviewModal) {
        closeReview();
    }
});

document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !reviewModal.classList.contains("hidden")) {
        closeReview();
    }
});


/* ===== START ===== */
drawMenu();
refreshTray();
