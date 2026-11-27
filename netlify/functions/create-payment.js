
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ message: "Method not allowed" })
    };
  }

  try {
    const { email, amount, invoiceId } =
      JSON.parse(event.body || "{}");

    if (
      !email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0 ||
      Number(amount) > 10000000
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Invalid payment details" })
      };
    }

    const response = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          amount: Math.round(Number(amount) * 100),
          reference: `CW-${Date.now()}`,
          metadata: { invoiceId: invoiceId || "" },
          callback_url: process.env.PAYSTACK_CALLBACK_URL
        })
      }
    );

    const result = await response.json();

    if (!response.ok || !result.status) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: result.message || "Payment initialization failed"
        })
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        authorization_url: result.data.authorization_url,
        reference: result.data.reference
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Payment service error" })
    };
  }
};
