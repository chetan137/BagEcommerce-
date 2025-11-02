<script>
    document.addEventListener('DOMContentLoaded', function () {
        const paymentMethodSelect = document.getElementById('paymentMethod');
        const payDeliveryChargeSection = document.getElementById('payDeliveryChargeSection');
        const payDeliveryChargeButton = document.getElementById('payDeliveryChargeButton');
        const checkoutForm = document.getElementById('checkoutForm');
        const orderId = '<%= order._id %>'; // Pass the orderId from the server

        paymentMethodSelect.addEventListener('change', function () {
            if (this.value === 'cod') {
                payDeliveryChargeSection.style.display = 'block';
            } else {
                payDeliveryChargeSection.style.display = 'none';
            }
        });

        payDeliveryChargeButton.addEventListener('click', function (event) {
            event.preventDefault();
            // Update the action with the specific orderId for delivery charge payment
            checkoutForm.action = `/${orderId}/pay-delivery-charge`;
            checkoutForm.method = 'POST';
            checkoutForm.submit();
        });

        checkoutForm.addEventListener('submit', function (event) {
            // Prevent form submission if payment method is COD and delivery charge is not paid
            if (paymentMethodSelect.value === 'cod' && !deliveryChargePaid) {
                event.preventDefault();
                alert('You need to pay the delivery charge first.');
            }
        });
    });
</script>
