import { Button, Col, Form, Input, notification, Row, Space, Spin, Typography } from "antd";
import { ArrowLeftOutlined, LockOutlined, PhoneOutlined } from "@ant-design/icons";
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { authApi } from "../../api/api";
import { useAccount } from "../../store/account/AccountContext";
import { handleApiError } from "../../utilities/error-handler";

const RESEND_COOLDOWN_SECONDS = 60;

export default function ResetPassword() {
    const [requestForm] = Form.useForm();
    const [resetForm] = Form.useForm();
    const [notificationApi, notificationContextHolder] = notification.useNotification();
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [step, setStep] = useState<"request" | "reset">("request");
    const [phoneNumber, setPhoneNumber] = useState<string>("");

    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { state } = useAccount();

    useEffect(() => {
        const initialPhone =
            (location.state as { phoneNumber?: string } | null)?.phoneNumber ||
            state.accountDetails?.phoneNumber ||
            searchParams.get("phoneNumber") ||
            "";
        if (initialPhone) {
            requestForm.setFieldsValue({ phoneNumber: initialPhone });
            setPhoneNumber(initialPhone);
        }
    }, [location.state, state.accountDetails?.phoneNumber, searchParams, requestForm]);

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setInterval(() => {
            setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldown]);

    const handleRequestReset = async (values: { phoneNumber: string }) => {
        setLoading(true);
        const targetPhone = values.phoneNumber;
        try {
            await authApi.requestPasswordReset({ phoneNumber: targetPhone });
            setPhoneNumber(targetPhone);
            setStep("reset");
            setCooldown(RESEND_COOLDOWN_SECONDS);
            notificationApi.success({
                message: "OTP Sent",
                description: `A password reset code has been sent to ${targetPhone}.`,
            });
        } catch (error) {
            handleApiError(error, notificationApi);
        } finally {
            setLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (!phoneNumber || cooldown > 0) return;
        setResending(true);
        try {
            await authApi.requestPasswordReset({ phoneNumber });
            setCooldown(RESEND_COOLDOWN_SECONDS);
            notificationApi.success({
                message: "OTP Sent",
                description: `A new password reset code has been sent to ${phoneNumber}.`,
            });
        } catch (error) {
            handleApiError(error, notificationApi);
        } finally {
            setResending(false);
        }
    };

    const handleResetPassword = async (values: { code: string; newPassword: string }) => {
        if (!phoneNumber) return;
        setLoading(true);
        try {
            await authApi.resetPassword({
                phoneNumber,
                code: values.code,
                newPassword: values.newPassword,
            });
            notificationApi.success({
                message: "Password Reset",
                description: "Your password has been reset. Please log in.",
            });
            if (state.accountDetails?.phoneNumber === phoneNumber) {
                navigate("/login");
            } else {
                navigate("/");
            }
        } catch (error) {
            handleApiError(error, notificationApi);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ height: "100vh" }}>
            {notificationContextHolder}
            <Row
                justify="center"
                align="middle"
                style={{ height: "100%" }}
            >
                <Col xs={20} sm={20} md={6} lg={6} xl={6} xxl={6}>
                    {step === "request" ? (
                        <>
                            <Typography.Title level={3}>Reset your password</Typography.Title>
                            <Typography.Paragraph type="secondary">
                                Enter your phone number to receive a 6-digit password reset code.
                            </Typography.Paragraph>
                            <Form
                                key="request-form"
                                size="large"
                                layout="vertical"
                                form={requestForm}
                                name="requestPasswordReset"
                                style={{ maxWidth: 360 }}
                                onFinish={handleRequestReset}
                            >
                                <Form.Item
                                    name="phoneNumber"
                                    label="Phone Number"
                                    rules={[
                                        { required: true, message: "Please enter your phone number" },
                                        {
                                            pattern: /^(\+255|255|0)([678])\d{8}$/,
                                            message: "Invalid Tanzanian phone number",
                                        },
                                    ]}
                                >
                                    <Input
                                        prefix={<PhoneOutlined />}
                                        placeholder="0712345678"
                                        size="large"
                                    />
                                </Form.Item>

                                <Form.Item>
                                    <Button block type="primary" htmlType="submit" disabled={loading}>
                                        {loading ? <Spin /> : "Send Reset Code"}
                                    </Button>
                                </Form.Item>

                                <Form.Item>
                                    <Button type="default" onClick={() => navigate(-1)}>
                                        <ArrowLeftOutlined />
                                    </Button>
                                </Form.Item>
                            </Form>
                        </>
                    ) : (
                        <>
                            <Typography.Title level={3}>Set new password</Typography.Title>
                            <Typography.Paragraph type="secondary">
                                Enter the 6-digit code sent to <strong>{phoneNumber}</strong> and choose a new password.
                            </Typography.Paragraph>
                            <Form
                                key="reset-form"
                                size="large"
                                layout="vertical"
                                form={resetForm}
                                name="resetPassword"
                                style={{ maxWidth: 360 }}
                                onFinish={handleResetPassword}
                            >
                                <Form.Item
                                    name="code"
                                    label="Verification Code"
                                    rules={[
                                        { required: true, message: "Please enter the 6-digit OTP code" },
                                        { pattern: /^\d{6}$/, message: "OTP code must be 6 digits" },
                                    ]}
                                >
                                    <Input.OTP length={6} />
                                </Form.Item>

                                <Form.Item
                                    name="newPassword"
                                    label="New Password"
                                    rules={[
                                        { required: true, message: "Please enter a new password" },
                                        { min: 4, message: "Password must be at least 4 characters" },
                                    ]}
                                >
                                    <Input.Password prefix={<LockOutlined />} placeholder="New Password" />
                                </Form.Item>

                                <Form.Item
                                    name="confirmPassword"
                                    label="Confirm Password"
                                    dependencies={["newPassword"]}
                                    rules={[
                                        { required: true, message: "Please confirm your new password" },
                                        ({ getFieldValue }) => ({
                                            validator(_, value) {
                                                if (!value || getFieldValue("newPassword") === value) {
                                                    return Promise.resolve();
                                                }
                                                return Promise.reject(new Error("Passwords do not match"));
                                            },
                                        }),
                                    ]}
                                >
                                    <Input.Password prefix={<LockOutlined />} placeholder="Confirm Password" />
                                </Form.Item>

                                <Form.Item>
                                    <Button block type="primary" htmlType="submit" disabled={loading}>
                                        {loading ? <Spin /> : "Reset Password"}
                                    </Button>
                                </Form.Item>

                                <Form.Item>
                                    <Space style={{ width: "100%", justifyContent: "space-between" }}>
                                        <Button type="default" onClick={() => setStep("request")}>
                                            <ArrowLeftOutlined />
                                        </Button>
                                        <Button
                                            type="link"
                                            onClick={handleResendOtp}
                                            disabled={resending || cooldown > 0}
                                        >
                                            {cooldown > 0 ? `Resend OTP (${cooldown}s)` : "Resend OTP"}
                                        </Button>
                                    </Space>
                                </Form.Item>
                            </Form>
                        </>
                    )}
                </Col>
            </Row>
        </div>
    );
}
