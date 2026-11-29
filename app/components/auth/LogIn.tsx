import { Button, Checkbox, Col, Flex, Form, Input, notification, Row, Space, Spin } from "antd";
import { ArrowLeftOutlined, LockOutlined, PhoneOutlined, UserOutlined } from '@ant-design/icons';
import { useAccount } from "../../store/account/AccountContext";
import { useEffect, useState } from "react";
import { AccountAuthRequestDTO, AccountAuthResponseDTO } from "../../types/types";
import { handleApiError } from "../../utilities/error-handler";
import { authApi } from "../../api/api";
import { useNavigate } from "react-router";


export default function LogIn()
{
    const [form] = Form.useForm();
    const { state, dispatch } = useAccount();
    const [notificationApi, notificationContextHolder] = notification.useNotification();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);



    useEffect(() => {
        if (state?.accountDetails?.phoneNumber) 
        {
            form.setFieldsValue({ phoneNumber: state?.accountDetails?.phoneNumber});
        }
    }, [state]);

    const handleLogIn = async () =>
    {
        setLoading(true);
        const values = form.getFieldsValue();
        try
        {
            const request : AccountAuthRequestDTO = {
                phoneNumber: state.accountDetails?.phoneNumber??"",
                passWord: values.passWord
            };

            const response: AccountAuthResponseDTO = await authApi.logIn(request);

            dispatch(
            {
                type: "APPEND_JWT",
                payload: response.jwtToken
            });
           
            navigate("/user");
        }
        catch(error)
        {
            handleApiError(error,notificationApi);
        }
        finally
        {
            setLoading(false);
        }
        
    }
    
    return (
        <div style={{ height:"100vh" }}>
              {notificationContextHolder}
            <Row
                justify={'center'}
                align={'middle'}
                style={{ height: "100%" }}
            >
                <Col xs={20} sm={20} md={6} lg={6} xl={6} xxl={6} >
                    <Form
                        size="large"
                        layout="vertical"
                        form={form}
                        name="login"
                        initialValues={{ remember: true }}
                        style={{ maxWidth: 360 }}
                        onFinish={handleLogIn}
                    >
                        <Form.Item
                        >
                            <h1>Enter a password for {state.accountDetails?.phoneNumber}, to log in</h1>
                        </Form.Item>

                        <Form.Item
                            name="passWord"
                            rules={[{ required: true, message: 'Please input your Password!' }]}
                        >
                            <Input prefix={<LockOutlined />} type="password" placeholder="Password" />
                        </Form.Item>

                        <Form.Item>
                            <Flex justify="flex-end" align="center">
                                <Button
                                    type="link"
                                    style={{ padding: 0 }}
                                    onClick={() =>
                                        navigate("/reset-password", {
                                            state: { phoneNumber: state.accountDetails?.phoneNumber },
                                        })
                                    }
                                >
                                    Forgot password?
                                </Button>
                            </Flex>
                        </Form.Item>

                        <Form.Item>
                            <Button block type="primary" htmlType="submit" disabled={loading}>
                                {
                                    loading ? (
                                        <Spin />
                                    ):
                                    (
                                        <>Log In</>

                                    )
                                }
                            </Button>
                        </Form.Item>

                        <Form.Item>
                            <Button type="default" onClick={()=> navigate(-1)}>
                            <ArrowLeftOutlined />
                            </Button>
                        </Form.Item>
                    </Form>
                </Col>
            </Row>
              
        </div>
    );
}