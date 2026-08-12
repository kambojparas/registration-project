console.log("JavaScript Connected");


const form =
    document.querySelector("#registrationForm");


const message =
    document.querySelector("#message");


form.addEventListener("submit", async function (e) {

    e.preventDefault();


    console.log("Form Submitted");


    try {

        // Form data
        const formData = new FormData(form);


        // Object
        const data =
            Object.fromEntries(formData);


        console.log("Sending Data:", data);


        // Server request
        const response = await fetch("/register", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(data)

        });


        const result =
            await response.json();


        console.log("Server Response:", result);


        // Message
        message.textContent =
            result.message;


        if (result.success) {

            message.style.color = "green";

            form.reset();

        } else {

            message.style.color = "red";

        }


    } catch (error) {

        console.log("Error:", error);

        message.textContent =
            "Something went wrong";

        message.style.color = "red";

    }

});