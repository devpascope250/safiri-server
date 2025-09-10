import { Response, Request } from "express";
// import express validator
import { body, validationResult } from "express-validator";
import axios from "axios";
const paymentProviderValidation = [
    body("name").isString().withMessage("Name must be a string"),
    body("logo").isString().withMessage("Logo must be a string"),
    body("serviceCharge").isNumeric().withMessage("Service charge must be a number"),
    body("providerCharge").isNumeric().withMessage("Provider charge must be a number"),
    body("paymentApi").isString().withMessage("Payment API must be a string"),
    body("isActive").isBoolean().withMessage("IsActive must be a boolean"),
    body("systemStatus").isIn(["ACTIVE", "MAINTENANCE", "DISABLED"]).withMessage("Invalid system status"),
];



export const createProvider = async (req: Request, res: Response) => {
    const token = req.user?.authToken;
    const platform = req.user?.platform;
    await Promise.all(paymentProviderValidation.map(validation => validation.run(req)));
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    
    
    try{
        const save = await axios.post(`${process.env.PAYMENT_BACKEND_URL}/provider/register`, req.body, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(201).json(save.data);
    } catch (error) {
    console.log(error);
        return res.status(500).json({ error: error });
    }
};

// update provider

export const updateProvider = async (req: Request, res: Response) => {
    await Promise.all(paymentProviderValidation.map(validation => validation.run(req)));
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    const token = req.user?.authToken;
    const platform = req.user?.platform;
    try{
        const update = await axios.put(`${process.env.PAYMENT_BACKEND_URL}/provider/update/${req.params.id}`, req.body, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(200).json(update.data);
    } catch (error) {
        console.log(error);
        
        return res.status(500).json({ error: error });
    }
};


// get all providers

export const getAllProviders = async (req: Request, res: Response) => {
    const token = req.user?.authToken;
    const platform = req.user?.platform;

    try {
        const response = await axios.get(`${process.env.PAYMENT_BACKEND_URL}/provider/all`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(200).json(response.data);
    } catch (error) {
        return res.status(500).json({ error: error });
    }
};


export const userAddPaymentMethod = async (req: Request, res: Response) => {
    const token = req.user?.authToken;
    const platform = req.user?.platform;
    try {
        const response = await axios.post(`${process.env.PAYMENT_BACKEND_URL}/add-user/payment-method`, req.body, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform,
                'x-parent-id': req.user?.partner?.id,
                'x-user-type': req.user?.userType
            }
        });
        return res.status(201).json(response.data);
    } catch (error) {
      console.log(error);
           if (axios.isAxiosError(error) && error.response) {
            return res.status(500).json({ message: error.response.data.message });
        }
        return res.status(500).json({ message: 'An unknown error occurred' });
    }
};

export const getUserPaymentMethods = async (req: Request, res: Response) => {
    const token = req.user?.authToken;
    const platform = req.user?.platform;

    try {
        const response = await axios.get(`${process.env.PAYMENT_BACKEND_URL}/user/payment-methods`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform,
                'x-user-type': req.user?.userType
            }
        });
        return res.status(200).json(response.data);
    } catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
};


// get all transaction

export const getUserTransactions = async (req: Request, res: Response) => {
    const token = req.user?.authToken;
    const platform = req.user?.platform;
    try {
        const response = await axios.get(`${process.env.PAYMENT_BACKEND_URL}/user/transactions`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(200).json(response.data);
    } catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
};

// get partner transactions

export const getPartnerTransactions = async (req: Request, res: Response) => {
    try{
        const token = req.user?.authToken;
        const platform = req.user?.platform;

        const response = await axios.get(`${process.env.PAYMENT_BACKEND_URL}/partner/transactions`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(200).json(response.data);
    } catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
}

// get admin transaction logs
export const getAdminTransactionsLogs = async (req: Request, res: Response) => {
    const token = req.user?.authToken;
    const platform = req.user?.platform;
    try {
        const response = await axios.get(`${process.env.PAYMENT_BACKEND_URL}/admin/transactions/logs`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform
            }
        });
        return res.status(200).json(response.data);
    } catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
};

export const getUserPaymentProvider = async (req: Request, res: Response) => {
    const token = req.user?.authToken;
    const platform = req.user?.platform;

    try {
        const response = await axios.get(`${process.env.PAYMENT_BACKEND_URL}/user/payment-providers`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'x-platform': platform,
                'x-user-type': req.user?.userType
            }
        });
        return res.status(200).json(response.data);
    } catch (error) {
        console.log(error);
        return res.status(500).json({ error: error });
    }
};
