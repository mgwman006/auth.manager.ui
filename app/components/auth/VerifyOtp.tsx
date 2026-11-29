import { Button, Col, Form, Input, notification, Row, Space, Spin, Typography } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { authApi } from "../../api/api";
import { useAccount } from "../../store/account/AccountContext";
import { handleApiError } from "../../utilities/error-handler";

const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyOtp() {
    const [form] = Form.useForm();
    const [notificationApi, notificationContextHolder] = notification.useNotification();
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { state } = useAccount();

    const phoneNumber: string =
        (location.state as { phoneNumber?: string } | null)?.phoneNumber ||
        state.accountDetails?.phoneNumber ||
        searchParams.get("phoneNumber") ||
        "";

    useEffect(() => {
        if (!phoneNumber) {
            navigate("/register", { replace: true });
        }
    }, [phoneNumber, navigate]);

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setInterval(() => {
            setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldown]);

    const handleVerifyOtp = async () => {
        if (!phoneNumber) return;
        setLoading(true);
        const values = form.getFieldsValue();
        try {
            await authApi.verifyOtp({
                phoneNumber,
                code: values.code,
            });
            notificationApi.success({
                message: "Phone Verified",
                description: "Your phone number has been verified. Please log in.",
            });
            navigate("/login");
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
            await authApi.sendOtp({ phoneNumber });
            setCooldown(RESEND_COOLDOWN_SECONDS);
            notificationApi.success({
                message: "OTP Sent",
                description: `A new verification code has been sent to ${phoneNumber}.`,
            });
        } catch (error) {
            handleApiError(error, notificationApi);
        } finally {
            setResending(false);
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
                    <Typography.Title level={3}>Verify your phone number</Typography.Title>
                    <Typography.Paragraph type="secondary">
                        Enter the 6-digit verification code sent to <strong>{phoneNumber}</strong>
                    </Typography.Paragraph>

                    <Form
                        size="large"
                        layout="vertical"
                        form={form}
                        name="verifyOtp"
                        style={{ maxWidth: 360 }}
                        onFinish={handleVerifyOtp}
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

                        <Form.Item>
                            <Button block type="primary" htmlType="submit" disabled={loading}>
                                {loading ? <Spin /> : "Verify"}
                            </Button>
                        </Form.Item>

                        <Form.Item>
                            <Space style={{ width: "100%", justifyContent: "space-between" }}>
                                <Button type="default" onClick={() => navigate(-1)}>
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
                </Col>
            </Row>
        </div>
    );
}
