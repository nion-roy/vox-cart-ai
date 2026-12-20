<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Re: {{ $contactMessage->subject }}</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #f8fafc; color: #0f172a; margin: 0; padding: 24px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h2 style="margin: 0 0 12px; font-size: 18px; color: #0f172a;">
            Hello {{ $contactMessage->name }},
        </h2>
        <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #334155;">
            Thank you for reaching out to {{ config('app.name') }}. Here is our reply to your inquiry:
        </p>

        <div style="background: #f1f5f9; border-left: 4px solid #4f46e5; border-radius: 8px; padding: 14px 16px; margin-bottom: 20px; font-size: 14px; line-height: 1.6; color: #0f172a; white-space: pre-line;">{{ $contactMessage->admin_reply }}</div>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 14px; font-size: 12px; color: #64748b;">
            <p style="margin: 0 0 6px;"><strong>Your Original Message ({{ $contactMessage->subject }}):</strong></p>
            <p style="margin: 0; white-space: pre-line;">{{ $contactMessage->message }}</p>
        </div>
    </div>
</body>
</html>
