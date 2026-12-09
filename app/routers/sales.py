from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database.connection import get_db
from app.models.sale import Sale, SaleItem
from app.models.product import Product
from app.models.inventory import Inventory
from app.models.stock_movement import StockMovement
from app.schemas.sale_schema import SaleCreate, SaleResponse


router = APIRouter(
    prefix="/sales",
    tags=["Sales"]
)


def money(value):
    return Decimal(str(value)).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )


# Create Sale
@router.post("/", response_model=SaleResponse)
def create_sale(
    sale_data: SaleCreate,
    db: Session = Depends(get_db)
):

    if not sale_data.items:
        raise HTTPException(
            status_code=400,
            detail="Sale must contain at least one product"
        )

    try:
        # Combine duplicate products in the cart
        cart = {}

        for item in sale_data.items:

            quantity = Decimal(str(item.quantity))

            if quantity <= 0:
                raise HTTPException(
                    status_code=400,
                    detail="Quantity must be greater than zero"
                )

            cart[item.product_id] = (
                cart.get(item.product_id, Decimal("0")) + quantity
            )

        total_amount = Decimal("0.00")
        sale_items = []
        inventory_updates = []

        # Lock and validate inventory
        for product_id, quantity in cart.items():

            product = db.query(Product).filter(
                Product.id == product_id
            ).first()

            if not product:
                raise HTTPException(
                    status_code=404,
                    detail=f"Product {product_id} not found"
                )

            inventory = (
                db.query(Inventory)
                .filter(Inventory.product_id == product_id)
                .with_for_update()
                .first()
            )

            if not inventory:
                raise HTTPException(
                    status_code=404,
                    detail=f"Inventory not initialized for {product.name}"
                )

            available = Decimal(str(inventory.quantity))

            if available < quantity:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Insufficient stock for {product.name}. "
                        f"Available: {available}"
                    )
                )

            unit_price = money(product.price)
            subtotal = money(quantity * unit_price)

            total_amount += subtotal

            sale_items.append(
                SaleItem(
                    product_id=product_id,
                    quantity=quantity,
                    unit_price=unit_price,
                    subtotal=subtotal
                )
            )

            inventory_updates.append(
                (inventory, product_id, quantity, product.name)
            )

        total_amount = money(total_amount)

        # Create sale
        sale = Sale(
            total_amount=total_amount,
            payment_method=sale_data.payment_method,
            status="COMPLETED",
            items=sale_items
        )

        db.add(sale)
        db.flush()

        # Deduct stock and record movements
        for inventory, product_id, quantity, product_name in inventory_updates:

            inventory.quantity -= quantity

            movement = StockMovement(
                product_id=product_id,
                movement_type="OUT",
                quantity=quantity,
                note=f"Sale #{sale.id}"
            )

            db.add(movement)

        db.commit()
        db.refresh(sale)

        return sale

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()

        # Log the actual exception in your application logger.
        raise HTTPException(
            status_code=500,
            detail="Sale creation failed. Check application logs."
        )


# Get All Sales
@router.get("/", response_model=list[SaleResponse])
def get_sales(db: Session = Depends(get_db)):

    sales = (
        db.query(Sale)
        .options(joinedload(Sale.items))
        .order_by(Sale.id.desc())
        .all()
    )

    return sales


# Get Sale By ID
@router.get("/{sale_id}", response_model=SaleResponse)
def get_sale(
    sale_id: int,
    db: Session = Depends(get_db)
):

    sale = (
        db.query(Sale)
        .options(joinedload(Sale.items))
        .filter(Sale.id == sale_id)
        .first()
    )

    if not sale:
        raise HTTPException(
            status_code=404,
            detail="Sale not found"
        )

    return sale
